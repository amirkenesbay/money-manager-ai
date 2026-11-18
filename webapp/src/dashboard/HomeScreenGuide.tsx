import { useState } from 'react'
import { strings } from '../strings'
import { ANDROID_PLATFORM, telegramPlatform } from '../telegram/telegramEnv'
import { Button } from '../ui/Button'
import { PhoneIcon } from '../ui/icons'
import { Sheet } from '../ui/Sheet'
import { SHEET_TITLE } from '../ui/textStyles'

const GUIDE_VIDEOS = {
  ios: `${import.meta.env.BASE_URL}guides/home-screen-ios.mp4`,
  android: `${import.meta.env.BASE_URL}guides/home-screen-android.mp4`,
}

const guideVideo = (): string => (telegramPlatform() === ANDROID_PLATFORM ? GUIDE_VIDEOS.android : GUIDE_VIDEOS.ios)

export function HomeScreenGuide({ onAdd, onClose }: { onAdd: () => void; onClose: () => void }) {
  const [videoMissing, setVideoMissing] = useState(false)
  return (
    <Sheet label={strings.homeScreenGuideTitle} onClose={onClose}>
      <h2 className={SHEET_TITLE}>{strings.homeScreenGuideTitle}</h2>
      <div className="flex aspect-[9/16] max-h-[45vh] w-[min(14rem,60%)] items-center justify-center self-center overflow-hidden rounded-card bg-(--tint) [&_video]:size-full [&_video]:object-cover">
        {videoMissing
          ? <span className="text-accent [transform:scale(2)]" aria-hidden="true"><PhoneIcon /></span>
          : <video src={guideVideo()} autoPlay muted loop playsInline aria-label={strings.homeScreenGuideTitle} onError={() => setVideoMissing(true)} />}
      </div>
      <ol className="m-0 flex flex-col gap-1.5 pl-5 text-sm text-muted">
        {strings.homeScreenGuideSteps(strings.homeScreenAdd).map((step) => <li key={step}>{step}</li>)}
      </ol>
      <Button onClick={onAdd}>{strings.homeScreenAdd}</Button>
    </Sheet>
  )
}
