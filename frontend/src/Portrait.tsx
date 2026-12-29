// Original neutral illustration, used instead of photographs whose identity and licence are unverified.
export default function Portrait({name}:{name:string}){
  return <figure><svg viewBox="0 0 120 120" width="160" role="img" aria-label={`Illustration of an astronaut helmet, not a likeness of ${name}`}>
    <rect width="120" height="120" rx="12" fill="#0d1230"/><path d="M22 120c4-30 72-30 76 0z" fill="#2c3566"/><circle cx="60" cy="54" r="34" fill="#e8ecff"/><rect x="36" y="38" width="48" height="32" rx="16" fill="#050714"/><path d="M46 46q8-5 18-3" stroke="#67e8f9" strokeWidth="3" fill="none" strokeLinecap="round"/></svg>
    <figcaption>Illustration, not a likeness.</figcaption></figure>;
}
