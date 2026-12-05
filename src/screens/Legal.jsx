import { Link } from 'react-router-dom'
import Snow from '../components/Snow'
import { ChevronLeftIcon } from '../components/Icons'
import { useAuth } from '../auth'

// Plain-language Terms and Privacy pages. Open to everyone (Google's sign-in
// consent screen links here too). Set VITE_CONTACT_EMAIL in .env to show a
// contact address.
const CONTACT = import.meta.env.VITE_CONTACT_EMAIL
const UPDATED = 'December 5, 2026'

function Contact() {
  return CONTACT ? <a href={`mailto:${CONTACT}`}>{CONTACT}</a> : 'the person who invited you to the app'
}

const PAGES = {
  privacy: {
    title: 'Privacy',
    sections: [
      {
        heading: 'What we keep',
        body: (
          <ul>
            <li>From your Google account: your name, email address and profile photo. We never see your password.</li>
            <li>Groups you create or join: the group name, spending limit, dates and who’s in it.</li>
            <li>Your wish list ideas.</li>
            <li>After a draw: who you’re giving to.</li>
          </ul>
        ),
      },
      {
        heading: 'Who can see what',
        body: (
          <ul>
            <li>People in a group see each other’s names.</li>
            <li>Anyone signed in who has a group’s join code can see its name, spending limit, dates and organizer before joining.</li>
            <li>Only you can see who you drew. Names are shuffled on the organizer’s phone when they draw names, but the app never shows anyone the full list, including the organizer.</li>
            <li>In each group, only the person who drew you can see your wish list, and only after names are drawn.</li>
          </ul>
        ),
      },
      {
        heading: 'Where it’s stored',
        body: (
          <p>
            Everything is stored with Google Firebase (sign-in and database) in the United States. There are no ads, no
            analytics and no tracking, and your information is never sold or shared for marketing.
          </p>
        ),
      },
      {
        heading: 'Deleting your information',
        body: (
          <p>
            You can remove wish list ideas at any time. To delete your account and everything linked to it, contact{' '}
            <Contact />.
          </p>
        ),
      },
    ],
  },
  terms: {
    title: 'Terms',
    sections: [
      {
        heading: 'Using Secret Santa',
        body: (
          <p>
            Secret Santa is a free app for organizing gift exchanges with people you know. By signing in you agree to
            these terms. Please use it for friendly gift swaps, and don’t use it to bother, mislead or harm anyone.
          </p>
        ),
      },
      {
        heading: 'Your groups and gifts',
        body: (
          <p>
            Organizers set the spending limit and dates, and draw names when everyone has joined. The app picks a
            match for everyone at once. After that no one else can join, and the draw can’t be redone. The app doesn’t handle money, shopping or delivery: buying and
            swapping gifts happens between you and your group.
          </p>
        ),
      },
      {
        heading: 'What you add',
        body: (
          <p>
            You’re responsible for the group names and wish list ideas you add. Keep them kind, and don’t include
            anything private you wouldn’t want your group to see.
          </p>
        ),
      },
      {
        heading: 'No guarantees',
        body: (
          <p>
            The app is provided as is. We do our best to keep it working and your information safe, but we can’t
            promise it will always be available or free of mistakes. We may change or stop the app, and update these
            terms; the date below shows the latest version.
          </p>
        ),
      },
      {
        heading: 'Questions',
        body: (
          <p>
            Contact <Contact />.
          </p>
        ),
      },
    ],
  },
}

export default function Legal({ kind }) {
  const { user } = useAuth()
  const page = PAGES[kind]

  return (
    <main className="screen stub legal">
      <Snow variant="top" />
      <Link to={user ? '/profile' : '/signin'} aria-label="Back" className="back-btn">
        <ChevronLeftIcon />
      </Link>

      <div className="page-head">
        <h1 className="h-display page-title">{page.title}</h1>
        <p className="page-sub">Last updated {UPDATED}</p>
      </div>

      <article className="card legal__card">
        {page.sections.map((s) => (
          <section key={s.heading} className="legal__section">
            <h2 className="legal__heading">{s.heading}</h2>
            {s.body}
          </section>
        ))}
      </article>

      <p className="legal__switch">
        {kind === 'privacy' ? <Link to="/terms">Read the Terms</Link> : <Link to="/privacy">Read the Privacy notice</Link>}
      </p>
    </main>
  )
}
