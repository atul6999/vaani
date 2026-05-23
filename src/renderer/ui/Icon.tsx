import type {
  MouseEvent as ReactMouseEvent,
  ReactNode
} from 'react'

export type IconName =
  | 'check'
  | 'copy'
  | 'download'
  | 'help'
  | 'key'
  | 'mic'
  | 'paste'
  | 'power'
  | 'refresh'
  | 'trash'

export function Icon({ name }: { name: IconName }) {
  if (name === 'check') {
    return (
      <svg className="icon" aria-hidden="true" viewBox="0 0 24 24">
        <path d="M20 6 9 17l-5-5" />
      </svg>
    )
  }

  if (name === 'copy') {
    return (
      <svg className="icon" aria-hidden="true" viewBox="0 0 24 24">
        <rect x="9" y="9" width="11" height="11" rx="2" />
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
      </svg>
    )
  }

  if (name === 'download') {
    return (
      <svg className="icon" aria-hidden="true" viewBox="0 0 24 24">
        <path d="M12 3v12" />
        <path d="m7 10 5 5 5-5" />
        <path d="M5 21h14" />
      </svg>
    )
  }

  if (name === 'help') {
    return (
      <svg className="icon" aria-hidden="true" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="10" />
        <path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.8c-.9.7-1.9 1.2-1.9 2.7" />
        <path d="M12 17h.01" />
      </svg>
    )
  }

  if (name === 'key') {
    return (
      <svg className="icon" aria-hidden="true" viewBox="0 0 24 24">
        <circle cx="7.5" cy="14.5" r="4.5" />
        <path d="M11 11 21 1" />
        <path d="m16 6 2 2" />
        <path d="m19 3 2 2" />
      </svg>
    )
  }

  if (name === 'mic') {
    return (
      <svg className="icon" aria-hidden="true" viewBox="0 0 24 24">
        <rect x="9" y="2" width="6" height="12" rx="3" />
        <path d="M5 10a7 7 0 0 0 14 0" />
        <path d="M12 17v5" />
        <path d="M8 22h8" />
      </svg>
    )
  }

  if (name === 'paste') {
    return (
      <svg className="icon" aria-hidden="true" viewBox="0 0 24 24">
        <path d="M8 4h8" />
        <path d="M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z" />
        <path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2" />
      </svg>
    )
  }

  if (name === 'power') {
    return (
      <svg className="icon" aria-hidden="true" viewBox="0 0 24 24">
        <path d="M12 2v10" />
        <path d="M18.4 6.6a9 9 0 1 1-12.8 0" />
      </svg>
    )
  }

  if (name === 'refresh') {
    return (
      <svg className="icon" aria-hidden="true" viewBox="0 0 24 24">
        <path d="M21 12a9 9 0 0 0-15-6.7L3 8" />
        <path d="M3 3v5h5" />
        <path d="M3 12a9 9 0 0 0 15 6.7l3-2.7" />
        <path d="M21 21v-5h-5" />
      </svg>
    )
  }

  return (
    <svg className="icon" aria-hidden="true" viewBox="0 0 24 24">
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  )
}

export function IconButton({
  className = '',
  disabled = false,
  icon,
  label,
  onClick
}: {
  className?: string
  disabled?: boolean
  icon: IconName
  label: string
  onClick?: (event: ReactMouseEvent<HTMLButtonElement>) => void
}) {
  return (
    <button
      aria-label={label}
      className={`icon-button ${className}`.trim()}
      disabled={disabled}
      title={label}
      type="button"
      onClick={onClick}
    >
      <Icon name={icon} />
    </button>
  )
}

export function IconText({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <span className="button-content">
      <Icon name={icon} />
      <span>{children}</span>
    </span>
  )
}

export function InfoHint({ label }: { label: string }) {
  return (
    <span className="info-hint" aria-label={label} role="img" tabIndex={0} title={label}>
      <Icon name="help" />
    </span>
  )
}

export function FieldLabel({ children, hint }: { children: ReactNode; hint: string }) {
  return (
    <span className="field-label-text">
      <span>{children}</span>
      <InfoHint label={hint} />
    </span>
  )
}
