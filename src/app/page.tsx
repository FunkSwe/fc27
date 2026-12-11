import FunkcampStory from './_components/FunkcampStory';
import Link from 'next/link';
import styles from './page.module.css';
import { cookies } from 'next/headers';
import { HOLIDAY_INTRO_COOKIE } from '@/lib/holidayIntro';
import HolidayIntro from './_components/HolidayIntro';

export default async function Home() {
  const cookieStore = await cookies();

  if (cookieStore.get(HOLIDAY_INTRO_COOKIE)?.value !== 'seen') {
    return <HolidayIntro />;
  }

  return (
    <main id="top">
      <FunkcampStory />
      <nav className={styles.footerNav} aria-label="Explore Funkcamp">
        <Link href="/info">
          Info <span aria-hidden="true">↗</span>
        </Link>
        <Link href="/teachers">
          Teachers <span aria-hidden="true">↗</span>
        </Link>
        <Link href="/registration">
          Contact <span aria-hidden="true">↗</span>
        </Link>
      </nav>
    </main>
  );
}
