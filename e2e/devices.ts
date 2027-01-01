export const devices = {
  phone: { viewport: { width: 375, height: 700 }, hasTouch: true, isMobile: true },
  computer: { viewport: { width: 1280, height: 800 } },
}

/** Also the narrowest screen the app supports. */
export const allDevices = {
  ...devices,
  'small phone': { ...devices.phone, viewport: { width: 320, height: 568 } },
}
