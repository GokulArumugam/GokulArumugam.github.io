/* eslint-disable @next/next/no-img-element */
import { nowPlaying } from "@/lib/personal";
import styles from "@/app/home.module.css";

const cards = [
  {
    image: "/images/f1.webp",
    alt: "Ayrton Senna, Alain Prost, Nigel Mansell and Nelson Piquet sitting together at the track",
    title: "F1",
    text: "Sundays are booked. I have opinions about tyre strategy and no qualifications.",
    position: "50% 30%",
  },
  {
    image: "/images/nba-team-usa.webp",
    alt: "Stephen Curry, Kevin Durant and LeBron James in Team USA jerseys",
    title: "NBA",
    text: "Tip-off is around 6 AM here. Only thing I’ve ever been early for.",
    position: "50% 28%",
  },
  {
    image: "/images/blr-auto.webp",
    alt: "View from the back seat of an auto in Bengaluru",
    title: "Autos across Bengaluru",
    text: "4 km, 45 minutes. Great time to think about throughput.",
    position: "50% 50%",
  },
  {
    image: "/images/now-playing.webp",
    alt: "Gokul wearing headphones",
    title: "On repeat",
    text: `${nowPlaying.title}, ${nowPlaying.artist}. Still.`,
    position: "50% 40%",
  },
];

export default function OffTheClock() {
  return (
    <div className={styles.offClock}>
      {cards.map((card) => (
        <figure key={card.title}>
          <img src={card.image} alt={card.alt} width="400" height="450" loading="lazy" style={{ objectPosition: card.position }} />
          <figcaption><strong>{card.title}</strong>{card.text}</figcaption>
        </figure>
      ))}
    </div>
  );
}
