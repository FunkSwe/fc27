'use client';

import { useEffect } from 'react';
import { HOLIDAY_INTRO_COOKIE, HOLIDAY_INTRO_MAX_AGE } from '@/lib/holidayIntro';
import styles from './HolidayIntro.module.scss';

export default function HolidayIntro() {
  useEffect(() => {
    // Remember the visit even if the visitor leaves before pressing Enter site.
    document.cookie = `${HOLIDAY_INTRO_COOKIE}=seen; Path=/; Max-Age=${HOLIDAY_INTRO_MAX_AGE}; SameSite=Lax${window.location.protocol === 'https:' ? '; Secure' : ''}`;
  }, []);

  return (
    <main className={styles.intro} data-holiday-intro aria-label="Funkcamp Christmas intro">
      <iframe
        className={styles.story}
        src="/holiday-intro/index.html"
        title="A Little Holiday Funk — an interactive Funkcamp Christmas story"
      />
      {/* A full navigation also clears the intro and stops any playing music. */}
      <a className={styles.enterSite} href="/xmas-intro/enter">
        Enter site <span aria-hidden="true">↗</span>
      </a>
    </main>
  );
}
