import { Google_Sans } from 'next/font/google'
import Image from 'next/image'
import googleG from './google-g.png'

// Loaded here and not in the layout, so only pages with this button download it.
const googleSans = Google_Sans({
  weight: '500',
  subsets: ['latin'],
  fallback: ['Roboto', 'Arial', 'sans-serif'],
})

// Google's light button, scaled evenly from their 40px. Keep their colors, font and logo.
const looks = {
  main: { button: 'min-h-14 gap-3.5 text-[1.225rem] short:min-h-12.5', logo: 28 },
  second: { button: 'min-h-12 gap-3 text-[1.05rem] short:min-h-11', logo: 24 },
}

export function GoogleButton({
  look = 'main',
  children,
  ...props
}: React.ComponentProps<'button'> & { look?: keyof typeof looks }) {
  const { button, logo } = looks[look]
  return (
    <button
      {...props}
      className={`${googleSans.className} ${button} flex w-full cursor-pointer touch-manipulation items-center justify-center rounded-button border border-[#747775] bg-white px-3 leading-7 text-[#1f1f1f] active:scale-97`}
    >
      <Image src={googleG} alt="" width={logo} height={logo} unoptimized />
      {children}
    </button>
  )
}
