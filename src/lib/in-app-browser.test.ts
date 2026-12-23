import { expect, test } from 'vitest'
import { isInAppBrowser } from './in-app-browser'

const iPhone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)'
const androidApp =
  'Mozilla/5.0 (Linux; Android 14; SM-S918B Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36'

test.each([
  ['Messenger, iPhone', `${iPhone} Mobile/15E148 [FBAN/MessengerForiOS;FBAV/489.0.0.35.109;FBBV/690183838;FBDV/iPhone15,2;FBMD/iPhone;FBSN/iOS;FBSV/18.5;FBSS/3;FBCR/;FBID/phone;FBLC/en_US;FBOP/5]`],
  ['Messenger, Android', `${androidApp} [FB_IAB/Orca-Android;FBAV/489.0.0.60.109;]`],
  ['Facebook, iPhone', `${iPhone} Mobile/22F76 [FBAN/FBIOS;FBAV/515.0.0.42.90;FBBV/742116379;FBDV/iPhone14,5;FBMD/iPhone;FBSN/iOS;FBSV/18.5;FBSS/3;FBID/phone;FBLC/th_TH;FBOP/5]`],
  ['Facebook, Android', `${androidApp} [FB_IAB/FB4A;FBAV/494.0.0.55.73;]`],
  ['Instagram, iPhone', `${iPhone} Mobile/22F76 Instagram 382.0.0.28.84 (iPhone15,3; iOS 18_5; en_US; en; scale=3.00; 1290x2796; 736896393)`],
  ['Instagram, Android', `${androidApp} Instagram 361.0.0.46.88 Android (34/14; 450dpi; 1080x2125; samsung; SM-S918B; dm3q; qcom; en_US; 674675155)`],
  ['TikTok, iPhone', `${iPhone} Mobile/15E148 musical_ly_39.5.0 JsSdk/2.0 NetType/WIFI Channel/App Store ByteLocale/en Region/US isDarkMode/0 WKWebView/1 RevealType/Dialog`],
  ['TikTok in Southeast Asia, iPhone', `${iPhone} Mobile/15E148 trill_39.5.0 JsSdk/2.0 NetType/4G Channel/App Store ByteLocale/th Region/TH isDarkMode/1 WKWebView/1 BytedanceWebview/d8a21c6`],
  // Without the "wv" part, so the name alone must be enough.
  ['TikTok, Android', `${androidApp.replace('; wv', '')} trill_390503 JsSdk/1.0 NetType/WIFI Channel/googleplay AppName/trill app_version/39.5.3 ByteLocale/en ByteFullLocale/en Region/TH AppId/1180 Spark/1.6.9 AppVersion/39.5.3 BytedanceWebview/d8a21c6`],
  ['LINE, iPhone', `${iPhone} Mobile/15E148 Safari Line/15.8.0`],
  ['LINE, Android', `${androidApp} Line/15.8.1/IAB`],
  ['LinkedIn, iPhone', `${iPhone} Mobile/15E148 [LinkedInApp]/9.30.1`],
  ['Snapchat, iPhone', `${iPhone} Mobile/15E148 Snapchat/13.20.0.37 (like Safari/8615.3.12.10.2, panda)`],
  ['WeChat, iPhone', `${iPhone} Mobile/15E148 MicroMessenger/8.0.54(0x18003630) NetType/WIFI Language/en`],
  ['another Android app', androidApp],
])('in-app: %s', (_name, userAgent) => expect(isInAppBrowser(userAgent)).toBe(true))

test.each([
  ['Safari, iPhone', `${iPhone} Version/18.5 Mobile/15E148 Safari/604.1`],
  ['Safari, iPad', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15'],
  ['opened from the iPhone home screen', `${iPhone} Mobile/15E148`],
  ['Chrome, iPhone', `${iPhone} CriOS/131.0.6778.134 Mobile/15E148 Safari/604.1`],
  ['Firefox, iPhone', `${iPhone} FxiOS/133.0 Mobile/15E148 Safari/605.1.15`],
  ['Edge, iPhone', `${iPhone} Version/18.0 EdgiOS/131.0.2903.92 Mobile/15E148 Safari/604.1`],
  ['Google app, iPhone', `${iPhone} GSA/346.0.704810410 Mobile/15E148 Safari/604.1`],
  ['Chrome, Android', 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'],
  ['Samsung Internet', 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36'],
  ['Firefox, Android', 'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0'],
  ['Opera, Android', 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36 OPR/86.0.0.0'],
  ['Chrome, desktop', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'],
  ['a made-up browser called Online', `${iPhone} Online/2.0 Mobile/15E148 Safari/604.1`],
  ['nothing', ''],
])('normal: %s', (_name, userAgent) => expect(isInAppBrowser(userAgent)).toBe(false))
