import { socials } from "@/lib/personal";

export default function SocialLinks() {
  return (
    <span className="social-links">
      {socials.map((social) => (
        <a key={social.label} href={social.href} target="_blank" rel="noopener noreferrer" aria-label={social.label}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={social.icon} /></svg>
        </a>
      ))}
    </span>
  );
}
