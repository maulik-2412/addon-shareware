import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, Check, CirclePlay, Sparkles } from "lucide-react";

const steps = [
  ["01", "Build your event", "Create a branded page, customize your registration form, and set your ticket capacity."],
  ["02", "Share one link", "Publish a beautiful page that brings all the event details and sign-up in one place."],
  ["03", "Welcome your guests", "Track registrations live, export your attendee list, and keep everyone in the loop."],
];

export default function Home() {
  return (
    <main className="landing-page">
      <header className="site-nav">
        <Link className="brand" href="/" aria-label="Gather home"><span className="brand-mark"><CalendarDays size={18} /></span>gather<span className="brand-period">.</span></Link>
        <nav className="nav-links"><a href="#how-it-works">How it works</a><a href="#features">Features</a></nav>
        <div className="nav-actions"><Link href="/login" className="text-link">Log in</Link><Link href="/signup" className="button button-dark nav-cta">Start for free <ArrowRight size={15} /></Link></div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> YOUR NEXT GREAT EVENT STARTS HERE</div>
          <h1>Make it an event<br />worth <em>showing up for.</em></h1>
          <p className="hero-description">A thoughtful little toolkit to bring your people together. Create a page, collect registrations, and focus on the moments that matter.</p>
          <div className="hero-actions"><Link href="/signup" className="button button-coral">Create your event <ArrowUpRight size={16} /></Link><a className="watch-link" href="#how-it-works"><span className="play-icon"><CirclePlay size={21} /></span> See how it works</a></div>
          <div className="hero-proof"><div className="avatar-stack"><span>J</span><span>M</span><span>A</span><span>+</span></div><div><strong>Made for people who bring people together</strong><small>Workshops · Meetups · Conferences · More</small></div></div>
        </div>
        <div className="hero-art" aria-label="A preview of an event page">
          <div className="art-glow" />
          <div className="ticket ticket-back"><span>GATHER / 2026</span><i>✳</i><b>GOOD<br />THINGS<br />HAPPEN<br />TOGETHER.</b><small>YOUR PEOPLE ARE WAITING</small></div>
          <div className="ticket ticket-main"><div className="ticket-top"><span className="ticket-logo">✳</span><span>FIELD NOTES&nbsp; / &nbsp;NO. 08</span></div><div className="ticket-photo"><div className="sun-shape" /><div className="hill hill-one" /><div className="hill hill-two" /><span>THE CREATIVE<br />GATHERING</span></div><div className="ticket-bottom"><div><small>SEPTEMBER 14 · 10:00 AM</small><strong>A day to make<br />something new.</strong></div><span className="ticket-arrow">↗</span></div><div className="ticket-dots" /></div>
          <div className="floating-note"><span className="note-icon"><Check size={16} /></span><div><strong>You&apos;re on the list!</strong><small>That was easy, wasn&apos;t it?</small></div></div>
          <div className="art-caption"><Sparkles size={14} /> A little less admin. A lot more magic.</div>
        </div>
        <div className="hero-scroll"><ArrowDown size={14} /> SCROLL TO EXPLORE</div>
      </section>

      <section className="intro-strip" id="features"><span>THE GATHER WAY</span><p>From the first invite to the final high-five,<br /><em>we make getting together feel effortless.</em></p><div className="strip-decoration">✳</div></section>

      <section className="how-section" id="how-it-works">
        <div className="section-heading"><span className="eyebrow">A GOOD THING, IN THREE STEPS</span><h2>Less logistics.<br /><em>More togetherness.</em></h2></div>
        <div className="steps-grid">{steps.map(([number, title, description]) => <article className="step-card" key={number}><span className="step-number">{number}</span><div className="step-icon">{number === "01" ? <Sparkles /> : number === "02" ? <ArrowUpRight /> : <CalendarDays />}</div><h3>{title}</h3><p>{description}</p><span className="step-rule" /></article>)}</div>
      </section>

      <section className="bottom-cta"><div><span className="eyebrow">YOUR PEOPLE ARE OUT THERE</span><h2>Shall we get<br /><em>everyone together?</em></h2></div><Link href="/signup" className="button button-light">Let&apos;s make it happen <ArrowRight size={16} /></Link><span className="cta-star">✳</span></section>
      <footer className="site-footer"><Link className="brand" href="/"><span className="brand-mark"><CalendarDays size={17} /></span>gather<span className="brand-period">.</span></Link><span>Made for the moments that bring us closer.</span><span>© 2026 Gather events</span></footer>
    </main>
  );
}
