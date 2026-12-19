export const LoanLensLogo = ({ onClick }) => {
  return (
    <a
      className="brand"
      href="#planner"
      onClick={(event) => {
        event.preventDefault()
        onClick()
      }}
    >
      <span className="brand-mark">L</span>
      <span>
        loan<span className="brand-light">lens</span>
        <small>SMARTER LOAN PLANNING</small>
      </span>
    </a>
  )
}
