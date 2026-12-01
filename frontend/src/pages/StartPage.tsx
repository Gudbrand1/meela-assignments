import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { createSubmission } from '../api/client'
import { Button } from '../components/Button'
import { PageShell } from '../components/PageShell'

// Entry point ('/'): creates a fresh submission on the backend, then redirects to its resume URL
// (/form/:id). From that point on, the URL is the user's save-and-resume handle.
export function StartPage() {
  const navigate = useNavigate()
  const hasStarted = useRef(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    // Guard against React StrictMode running effects twice (which would create two submissions).
    if (hasStarted.current) {
      return
    }
    hasStarted.current = true

    createSubmission()
      .then((created) => navigate(`/form/${created.id}`, { replace: true }))
      .catch(() => setFailed(true))
  }, [navigate])

  return (
    <PageShell>
      <div className="flex flex-col items-center gap-4 text-center">
        {failed ? (
          <>
            <p className="text-base">We couldn't start the form. Please try again.</p>
            <Button
              onClick={() => {
                hasStarted.current = false
                setFailed(false)
                createSubmission()
                  .then((created) => navigate(`/form/${created.id}`, { replace: true }))
                  .catch(() => setFailed(true))
              }}
            >
              Try again
            </Button>
          </>
        ) : (
          <p className="text-base text-burgundy/70">Starting your form...</p>
        )}
      </div>
    </PageShell>
  )
}
