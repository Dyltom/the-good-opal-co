import {
  CareDropIcon,
  CraftBenchIcon,
  GiftBoxIcon,
  LoupeInspectIcon,
  OpalCabochonIcon,
} from '@/components/icons/OpalIcons'

const BODY_TONES = [
  {
    grade: 'N1 – N4',
    title: 'Black & Boulder',
    origin: 'Lightning Ridge & Queensland',
    summary:
      'Dark grey to jet-black potch or ironstone behind the colour bar gives maximum contrast and vivid electric fire.',
    sphereGradient:
      'radial-gradient(circle at 34% 28%, #58f0c8 0%, #15628d 32%, #0c1f32 68%, #070b11 100%)',
  },
  {
    grade: 'N5 – N6',
    title: 'Dark / Semi-Black',
    origin: 'Lightning Ridge & Mintabie',
    summary:
      'Medium-dark grey body tone that deepens teal, cobalt, and green play-of-colour at a more accessible price point.',
    sphereGradient:
      'radial-gradient(circle at 34% 28%, #85f0d6 0%, #3a8da8 36%, #2f3c46 72%, #1c2228 100%)',
  },
  {
    grade: 'N7 – N8',
    title: 'Crystal Opal',
    origin: 'Coober Pedy & Mintabie',
    summary:
      'Translucent to transparent silica allowing light to pass through the dome for glowing, three-dimensional colour.',
    sphereGradient:
      'radial-gradient(circle at 34% 28%, #ffffff 0%, #8de5dc 34%, #7baee8 66%, #9cb8be 100%)',
  },
  {
    grade: 'N9',
    title: 'White / Milky',
    origin: 'Coober Pedy, SA',
    summary:
      'Bright cream-white body tone displaying delicate pastel flashes of aqua, peach, lavender, and gold.',
    sphereGradient:
      'radial-gradient(circle at 34% 28%, #ffffff 0%, #f1efe7 42%, #cbe9e4 74%, #dcd4c6 100%)',
  },
] as const

const CARE_STEPS = [
  {
    title: 'Warm water & soft cloth',
    detail: 'Clean solid Australian opals gently with lukewarm water, mild soap, and a soft microfibre cloth.',
    Icon: CareDropIcon,
  },
  {
    title: 'Avoid ultrasonic cleaners',
    detail: 'Skip ultrasonic baths, steam jets, and harsh household chemicals—especially for doublets and triplets.',
    Icon: LoupeInspectIcon,
  },
  {
    title: 'Protect from hard knocks',
    detail: 'Opal rates 5.5–6.5 on the Mohs scale. Remove rings before gardening, gym sessions, or heavy bench work.',
    Icon: CraftBenchIcon,
  },
  {
    title: 'Store in a lined pouch',
    detail: 'Keep pieces separate from diamonds or sapphires so harder stones cannot scratch the polished dome.',
    Icon: GiftBoxIcon,
  },
] as const

export function OpalBodyToneAndCare() {
  return (
    <div className="space-y-12 pt-12 md:space-y-16 md:pt-[clamp(40px,4.5vw,72px)]">
      {/* Opal Body-Tone Scale (N1–N9) */}
      <section aria-labelledby="body-tone-heading" className="border-t border-rule-2 pt-8">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-accent">
              <OpalCabochonIcon className="h-4 w-4" />
              Australian Opal Scale
            </p>
            <h2
              id="body-tone-heading"
              className="mt-1.5 font-serif text-[1.625rem] leading-[1.1] tracking-[-0.015em] text-ink md:text-[clamp(1.625rem,2.4vw,2.25rem)]"
            >
              Understanding body tone (N1 – N9)
            </h2>
          </div>
          <p className="max-w-[46ch] text-sm leading-6 text-ink-2">
            Australian opals are graded by their background darkness—from jet black (N1) to milky
            white (N9)—which controls how strongly their colour pops.
          </p>
        </div>

        <div className="mt-6 grid border-y border-rule sm:grid-cols-2 lg:grid-cols-4">
          {BODY_TONES.map((tone) => (
            <div
              key={tone.grade}
              className="flex flex-col gap-3 border-b border-rule py-5 last:border-b-0 sm:px-5 sm:first:pl-0 sm:[&:nth-child(even)]:border-l lg:border-b-0 lg:px-5 lg:first:pl-0 lg:[&:not(:first-child)]:border-l"
            >
              <div className="flex items-center gap-3.5">
                <span
                  aria-hidden="true"
                  className="h-12 w-10 shrink-0 rounded-[50%_50%_48%_48%/54%_54%_46%_46%] border border-black/15 shadow-[inset_0_-4px_8px_rgb(0_0_0/0.35),inset_0_3px_6px_rgb(255_255_255/0.5),0_4px_10px_rgb(28_24_19/0.14)]"
                  style={{ backgroundImage: tone.sphereGradient }}
                />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-accent">
                    {tone.grade}
                  </p>
                  <h3 className="font-serif text-lg leading-tight text-ink">{tone.title}</h3>
                  <p className="text-[11px] text-ink-3">{tone.origin}</p>
                </div>
              </div>
              <p className="text-xs leading-5 text-ink-2">{tone.summary}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Everyday Opal Care Strip */}
      <section aria-labelledby="opal-care-heading" className="rounded-sm border border-rule bg-plinth/65 p-6 sm:p-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-accent">
              <CareDropIcon className="h-4 w-4" />
              Care &amp; longevity
            </p>
            <h2
              id="opal-care-heading"
              className="mt-1 font-serif text-2xl leading-tight text-ink"
            >
              Everyday care for Australian opal
            </h2>
          </div>
          <p className="max-w-[42ch] text-xs leading-5 text-ink-2">
            Solid Australian sedimentary opal is naturally stable and does not dry out—simple common
            sense keeps its polish bright for decades.
          </p>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CARE_STEPS.map(({ title, detail, Icon }) => (
            <div key={title} className="flex flex-col gap-2 border-t border-rule pt-4">
              <div className="flex items-center gap-2.5 text-ink">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-rule bg-bg text-accent">
                  <Icon className="h-4 w-4" />
                </span>
                <h3 className="font-serif text-base font-medium leading-snug text-ink">{title}</h3>
              </div>
              <p className="text-xs leading-5 text-ink-2">{detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
