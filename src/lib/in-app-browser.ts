// Google refuses sign-in inside browsers that are part of another app.
// If unsure, say no: a wrong "yes" hides the Google button from someone who could use it.

const IN_APP_MARKS = [
  /; wv\)/, // Android's own mark for a web page inside an app
  /\bFB(AN|AV|_IAB)\//, // Facebook and Messenger
  /\bInstagram \d/,
  /\b(musical_ly|trill)_\d|\bBytedanceWebview\//, // TikTok. "trill" is its name in Southeast Asia
  /\bLine\/\d/,
  /\b(LinkedInApp|Snapchat\/\d|MicroMessenger\/\d)/, // the last one is WeChat
]

export function isInAppBrowser(userAgent: string): boolean {
  return IN_APP_MARKS.some((mark) => mark.test(userAgent))
}
