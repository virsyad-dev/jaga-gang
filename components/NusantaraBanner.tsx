/** Ilustrasi Nusantara arch header (Joglo/Pos Ronda + obor/lentera emas). */
export function NusantaraBanner({ tagline }: { tagline: string }) {
  return (
    <div className="heroArch">
      <p>{tagline}</p>
      <svg
        viewBox="0 0 358 112"
        fill="none"
        stroke="#d6ad60"
        strokeWidth="1.3"
        strokeLinejoin="round"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M8 104V82M62 104V82M0 84l18-12 6-16h22l6 16 18 12zM28 104V90h14v14" />
        <path d="M296 104V84M350 104V84M288 86l18-11 6-14h22l6 14 18 11zM316 104V92h14v12" />
        <path d="M132 58l47-34 47 34zM179 24v-9M144 58v46M214 58v46M144 86h70M144 94h70M162 104V94M196 104V94" />
        <path d="M179 58v6M172 70a7 7 0 0 1 14 0v18a7 7 0 0 1-14 0zM179 71v16" fill="#d6ad60" fillOpacity=".18" />
        <circle cx="103" cy="80" r="17" fill="#e59a4a" fillOpacity=".16" stroke="none" />
        <path d="M96 104h14M99 104l2-12h4l2 12M99 92c-5-9 0-13 4-19 4 6 9 10 4 19zM103 80v7" />
        <circle cx="255" cy="80" r="17" fill="#e59a4a" fillOpacity=".16" stroke="none" />
        <path d="M248 104h14M251 104l2-12h4l2 12M251 92c-5-9 0-13 4-19 4 6 9 10 4 19zM255 80v7" />
        <path d="M0 104.5h358M0 109h358" strokeOpacity=".5" />
      </svg>
    </div>
  );
}
