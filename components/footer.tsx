'use client';
import Link from 'next/link';
import { useLang } from '@/lib/lang';

export function Footer() {
  const { country, t } = useLang();
  return (
    <footer className="no-print border-t border-line">
      <div className="mx-auto max-w-5xl space-y-2 px-4 py-6 text-[0.95rem] text-muted">
        <p>{t('HealthNet is a student project, not a hospital or a government service. It suggests who to see. It does not tell you what illness you have.',
          'HealthNet एक छात्र प्रोजेक्ट है, अस्पताल या सरकारी सेवा नहीं। यह बताता है कि किस डॉक्टर को दिखाएँ, बीमारी नहीं बताता।')}</p>
        <p className="flex flex-wrap gap-x-5 gap-y-1">
          <Link href={country === 'us' ? '/us/method' : '/method'} className="underline underline-offset-3 hover:text-ink">{t('How it works', 'यह कैसे काम करता है')}</Link>
          <a href="https://github.com/Shreyash289/HealthNet" className="underline underline-offset-3 hover:text-ink">{t('Source code', 'सोर्स कोड')}</a>
        </p>
      </div>
    </footer>
  );
}
