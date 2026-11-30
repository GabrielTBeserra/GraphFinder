import { Link } from 'react-router-dom';
import { ArrowUpRight, Download, Github, Monitor, Server, Workflow } from 'lucide-react';
import Particles from '../components/reactbits/Particles/Particles';
import SplitText from '../components/reactbits/SplitText/SplitText';
import GradientText from '../components/reactbits/GradientText/GradientText';
import DecryptedText from '../components/reactbits/DecryptedText/DecryptedText';
import TextType from '../components/reactbits/TextType/TextType';
import CountUp from '../components/reactbits/CountUp/CountUp';
import FadeContent from '../components/reactbits/FadeContent/FadeContent';
import SpotlightCard from '../components/reactbits/SpotlightCard/SpotlightCard';
import GlareHover from '../components/reactbits/GlareHover/GlareHover';
import ShinyText from '../components/reactbits/ShinyText/ShinyText';
import ClickSpark from '../components/reactbits/ClickSpark/ClickSpark';
import LogoLoop from '../components/reactbits/LogoLoop/LogoLoop';
import { CodeBlock } from '../components/docs/blocks';
import { langPath, useLang, useUi } from '../i18n';
import { landingCopy } from '../content/landing';
import releases from '../generated/releases.json';

const GITHUB_URL = 'https://github.com/GabrielTBeserra/GraphFinder';
const LANGS = ['TypeScript', 'Rust', 'Python', 'Go', 'JavaScript', 'C++', 'Java', 'Kotlin', 'C#', 'PHP', 'Ruby', 'Swift'];

function Hero() {
  const t = landingCopy(useLang());
  const ui = useUi();
  const lang = useLang();
  const version = (releases as any).latestVersion ?? 'v0.0.0';

  return (
    <section className="hero">
      <div className="hero-particles" aria-hidden="true">
        <Particles
          particleColors={['#22d3ee', '#a3e635', '#67e8f9']}
          particleCount={210}
          particleSpread={12}
          speed={0.1}
          particleBaseSize={2}
          moveParticlesOnHover
          particleHoverFactor={0.9}
          alphaParticles
          connections
          connectionDistance={155}
          opacity={0.8}
        />
      </div>
      <div className="hero-fade" aria-hidden="true" />

      <div className="hero-inner">
        <FadeContent duration={900} blur>
          <span className="eyebrow">
            <span className="eyebrow-pill">{version}</span>
            <DecryptedText
              text={t.eyebrow}
              animateOn="view"
              sequential
              speed={28}
              className="eyebrow-text"
            />
          </span>
        </FadeContent>

        <h1 className="hero-title">
          <SplitText
            text={t.titleA}
            tag="span"
            splitType="words, chars"
            delay={30}
            duration={0.9}
            from={{ opacity: 0, y: 40 }}
            to={{ opacity: 1, y: 0 }}
            staggerFrom="start"
            className="block"
            trigger="load"
          />
          <GradientText
            colors={['#22d3ee', '#a3e635', '#22d3ee']}
            animationSpeed={7}
            className="hero-grad block"
          >
            {t.titleB}
          </GradientText>
        </h1>

        <FadeContent duration={900} delay={0.35} blur>
          <p className="hero-lead">{t.lead}</p>
        </FadeContent>

        <FadeContent duration={800} delay={0.5}>
          <div className="hero-ctas">
            <Link to={langPath(lang, '/docs/client/overview')} className="btn-primary group">
              <span>{ui.cta.docs}</span>
              <span className="btn-icon">
                <ArrowUpRight size={15} />
              </span>
            </Link>
            <a
              href={`${GITHUB_URL}/releases/latest`}
              target="_blank"
              rel="noopener"
              className="btn-ghost group"
            >
              <Download size={15} />
              <ShinyText text={ui.cta.install} speed={3} />
            </a>
          </div>
        </FadeContent>

        <FadeContent duration={900} delay={0.65}>
          <div className="hero-terminal">
            <div className="terminal-bar">
              <span className="dots">
                <i />
                <i />
                <i />
              </span>
              <span className="terminal-title">{t.terminalTitle}</span>
            </div>
            <pre>
              <TextType
                as="span"
                text={t.terminalLines}
                typingSpeed={26}
                pauseDuration={1400}
                loop
                showCursor
                cursorCharacter="▍"
                cursorColor="#22d3ee"
              />
            </pre>
          </div>
        </FadeContent>

        <div className="hero-stats">
          {t.stats.map((s, i) => (
            <FadeContent key={s.label} duration={700} delay={0.75 + i * 0.1}>
              <div className="stat">
                <b>
                  {s.prefix ?? ''}
                  <CountUp to={s.value} duration={2.2} trigger="view" />
                  {s.suffix}
                </b>
                <span>{s.label}</span>
              </div>
            </FadeContent>
          ))}
        </div>
      </div>
    </section>
  );
}

function Modes() {
  const t = landingCopy(useLang());
  const lang = useLang();
  return (
    <section className="section">
      <FadeContent>
        <span className="kicker">{t.modes.kicker}</span>
        <h2 className="section-title">{t.modes.title}</h2>
      </FadeContent>
      <div className="modes-grid">
        {[
          { m: t.modes.client, icon: Monitor, href: '/docs/client/overview', spot: 'rgba(34,211,238,0.16)' },
          { m: t.modes.server, icon: Server, href: '/docs/server', spot: 'rgba(163,230,53,0.14)' },
        ].map(({ m, icon: Icon, href, spot }, i) => (
          <FadeContent key={m.tag} delay={i * 0.12}>
            <SpotlightCard className="mode-card" spotlightColor={spot}>
              <div className="mode-head">
                <span className="mode-tag">{m.tag}</span>
                <Icon size={22} className="mode-icon" />
              </div>
              <h3>{m.title}</h3>
              <p>{m.body}</p>
              <ul>
                {m.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              <Link to={langPath(lang, href)} className="mode-cta">
                {m.cta} <ArrowUpRight size={14} />
              </Link>
            </SpotlightCard>
          </FadeContent>
        ))}
      </div>
    </section>
  );
}

function Features() {
  const t = landingCopy(useLang());
  return (
    <section className="section">
      <FadeContent>
        <span className="kicker">{t.features.kicker}</span>
        <h2 className="section-title">{t.features.title}</h2>
      </FadeContent>
      <div className="bento">
        {t.features.items.map((f, i) => (
          <FadeContent key={f.title} delay={i * 0.07} className={f.wide ? 'span-wide' : ''}>
            <GlareHover
              className="bento-card h-full w-full"
              glareColor="#22d3ee"
              glareOpacity={0.12}
              glareAngle={-30}
              glareSize={280}
              transitionDuration={900}
              borderColor="#232328"
              borderRadius="20px"
              width="100%"
              height="100%"
            >
              <div className="bento-inner">
                <h3>{f.title}</h3>
                <p>{f.body}</p>
                {'tags' in f && f.tags && (
                  <div className="tagrow">
                    {f.tags.map((tag) => (
                      <span key={tag} className="tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </GlareHover>
          </FadeContent>
        ))}
      </div>
      <FadeContent delay={0.15}>
        <div className="lang-loop">
          <LogoLoop
            logos={LANGS.map((l) => ({ node: <span className="lang-chip">{l}</span>, title: l }))}
            speed={60}
            direction="left"
            logoHeight={34}
            gap={28}
            fadeOut
            fadeOutColor="#09090b"
            pauseOnHover
          />
        </div>
      </FadeContent>
    </section>
  );
}

function Pipeline() {
  const t = landingCopy(useLang());
  return (
    <section className="section">
      <FadeContent>
        <span className="kicker">
          <Workflow size={13} /> {t.pipeline.kicker}
        </span>
        <h2 className="section-title">{t.pipeline.title}</h2>
      </FadeContent>
      <div className="pipeline">
        {t.pipeline.steps.map((s, i) => (
          <FadeContent key={s.n} delay={i * 0.12} className="pipeline-step">
            <span className="pipe-num">{s.n}</span>
            <h4>{s.t}</h4>
            <p>{s.d}</p>
            {i < t.pipeline.steps.length - 1 && <span className="pipe-line" aria-hidden="true" />}
          </FadeContent>
        ))}
      </div>
    </section>
  );
}

function Releases() {
  const t = landingCopy(useLang());
  const data = releases as any;
  const latest = (data.releases ?? []).slice(0, 3);
  if (!latest.length) return null;
  return (
    <section className="section">
      <FadeContent>
        <span className="kicker">{t.releases.kicker}</span>
        <h2 className="section-title">{t.releases.title}</h2>
      </FadeContent>
      <div className="releases">
        {latest.map((r: any, i: number) => (
          <FadeContent key={r.tag} delay={i * 0.1}>
            <article className="release-card">
              <div className="release-head">
                <span className="release-tag">{r.tag}</span>
                <time>{r.date}</time>
              </div>
              {r.sections.slice(0, 2).map((s: any) => (
                <div key={s.heading} className="release-section">
                  <h5 dangerouslySetInnerHTML={{ __html: s.heading }} />
                  <ul>
                    {s.items.slice(0, 3).map((item: string, j: number) => (
                      <li key={j} dangerouslySetInnerHTML={{ __html: item }} />
                    ))}
                  </ul>
                </div>
              ))}
            </article>
          </FadeContent>
        ))}
      </div>
      <FadeContent delay={0.2}>
        <a className="releases-more" href={`${GITHUB_URL}/releases`} target="_blank" rel="noopener">
          <Github size={14} /> {data.latestVersion} ↗
        </a>
      </FadeContent>
    </section>
  );
}

function Cta() {
  const t = landingCopy(useLang());
  const ui = useUi();
  const lang = useLang();
  return (
    <section className="section cta-section">
      <FadeContent blur>
        <h2 className="cta-title">{t.cta.title}</h2>
        <p className="cta-body">{t.cta.body}</p>
      </FadeContent>
      <FadeContent delay={0.15}>
        <ClickSpark sparkColor="#22d3ee" sparkCount={10} sparkRadius={22}>
          <div className="cta-card">
            <CodeBlock title="bash" language="bash" code={t.cta.install} copyLabel={ui.docsUi.copy} copiedLabel={ui.docsUi.copied} />
            <Link to={langPath(lang, '/docs/client/install')} className="btn-primary group">
              <span>{t.cta.docs}</span>
              <span className="btn-icon">
                <ArrowUpRight size={15} />
              </span>
            </Link>
          </div>
        </ClickSpark>
      </FadeContent>
    </section>
  );
}

export default function Landing() {
  return (
    <>
      <Hero />
      <Modes />
      <Features />
      <Pipeline />
      <Releases />
      <Cta />
    </>
  );
}
