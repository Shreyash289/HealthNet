import dns from 'node:dns';
import { BlockList, isIP } from 'node:net';
import { Agent } from 'undici';

type LookupResult = { address: string; family: number };

/**
 * Some home routers fail to resolve npiregistry.cms.hhs.gov. Setting DNS_SERVERS=1.1.1.1
 * makes this process ask a different resolver without touching the machine's settings.
 */
export async function resolveHost(host: string): Promise<LookupResult[]> {
  const servers = process.env.DNS_SERVERS?.split(',').map((s) => s.trim()).filter(Boolean);
  if (!servers?.length) return dns.promises.lookup(host, { all: true });
  const resolver = new dns.promises.Resolver({ timeout: 4000, tries: 2 });
  resolver.setServers(servers);
  return (await resolver.resolve4(host)).map((address) => ({ address, family: 4 }));
}

const blocked = new BlockList();
for (const [net, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
] as const) blocked.addSubnet(net, prefix, 'ipv4');
const publicV6 = new BlockList();
publicV6.addSubnet('2000::', 3, 'ipv6');
for (const [net, prefix] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]] as const) {
  blocked.addSubnet(net, prefix, 'ipv6');
}

export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return !blocked.check(address, 'ipv4');
  // Only global unicast, minus tunnels and documentation ranges. IPv4-mapped addresses fall outside 2000::/3.
  if (family === 6) return publicV6.check(address, 'ipv6') && !blocked.check(address, 'ipv6');
  return false;
}

export class BlockedAddressError extends Error {}

function agent(publicOnly: boolean) {
  return new Agent({
    connections: 16,
    connect: {
      timeout: 6000,
      // Runs at connection time, so the address that was checked is the address that is dialled.
      lookup: (host, options, callback) => {
        resolveHost(host).then(
          (all) => {
            const usable = options.family ? all.filter((a) => a.family === options.family) : all;
            if (publicOnly && all.some((a) => !isPublicAddress(a.address))) {
              return callback(new BlockedAddressError('Address is not public'), '', 4);
            }
            const first = usable[0] ?? all[0];
            if (!first) return callback(new Error(`No address for ${host}`), '', 4);
            if (options.all) return (callback as unknown as (e: null, a: LookupResult[]) => void)(null, usable.length ? usable : all);
            callback(null, first.address, first.family);
          },
          (err: Error) => callback(err, '', 4),
        );
      },
    },
  });
}

/** For the fixed government endpoints named in this codebase. */
export const trustedAgent = agent(false);
/** For URLs a visitor typed in. Refuses private, loopback and link-local addresses. */
export const publicAgent = agent(true);
