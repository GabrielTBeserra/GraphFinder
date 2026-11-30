import { Link } from 'react-router-dom';
import { langPath, useLang, useUi } from '../i18n';
import Particles from '../components/reactbits/Particles/Particles';

export default function NotFound() {
  const ui = useUi();
  const lang = useLang();
  return (
    <div className="notfound">
      <Particles
        particleColors={['#22d3ee']}
        particleCount={80}
        particleSpread={12}
        speed={0.06}
        alphaParticles
        opacity={0.35}
        className="notfound-bg"
      />
      <h1>{ui.notFound.title}</h1>
      <p>{ui.notFound.body}</p>
      <Link to={langPath(lang, '/')} className="btn-primary">
        <span>{ui.notFound.back}</span>
      </Link>
    </div>
  );
}
