import type { PostalAddress } from './address';

export interface ProviderInput {
  name?: string;
  npi?: string;
  phone?: string;
  address?: string;
  website?: string;
}

/** `unknown` means the check could not be completed. It is never treated as a failure. */
export type CheckStatus = 'pass' | 'warn' | 'fail' | 'unknown' | 'skipped';
export type CheckId = 'npi' | 'name' | 'exclusion' | 'phone' | 'address' | 'freshness' | 'website';

export interface Check {
  id: CheckId;
  label: string;
  status: CheckStatus;
  summary: string;
  given?: string;
  found?: string;
}

export interface RegistryLocation extends PostalAddress {
  phone: string;
}

export interface RegistryRecord {
  npi: string;
  kind: 'person' | 'organization';
  name: string;
  first?: string;
  middle?: string;
  last?: string;
  credential?: string;
  otherNames: string[];
  active: boolean;
  specialties: string[];
  licenseStates: string[];
  locations: RegistryLocation[];
  lastUpdated: string;
}

export interface ExclusionHit {
  basis: 'npi' | 'name';
  name: string;
  npi: string;
  state: string;
  date: string;
  type: string;
  reason: string;
}

export type Verdict = 'excluded' | 'invalid' | 'mismatch' | 'review' | 'consistent' | 'incomplete';

export interface Report {
  input: ProviderInput;
  verdict: Verdict;
  headline: string;
  nextStep: string;
  /** Share of the weight of completed checks that agreed, 0 to 100. Null when nothing could be compared. */
  score: number | null;
  checks: Check[];
  record: RegistryRecord | null;
  exclusions: ExclusionHit[];
  exclusionListDate: string | null;
  checkedAt: string;
}
