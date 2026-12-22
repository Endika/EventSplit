import { useEffect } from 'react'

export const serviceWorker = { checks: 0, reloads: 0 }

const registration = {
  update: async () => {
    serviceWorker.checks++
  },
} as unknown as ServiceWorkerRegistration

interface Options {
  onRegisteredSW?: (swUrl: string, registration: ServiceWorkerRegistration | undefined) => void
}

/** Stands in for `virtual:pwa-register/react`, which only exists in a build with the PWA plugin. */
export function useRegisterSW(options: Options) {
  useEffect(() => options.onRegisteredSW?.('sw.js', registration), [options])
  return {
    updateServiceWorker: async () => {
      serviceWorker.reloads++
    },
  }
}
