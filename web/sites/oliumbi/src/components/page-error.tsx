import { useRouter } from "@tanstack/react-router";

export function PageError() {
	const router = useRouter();
	return (
		<div className="frame">
			<section className="status">
				<p className="label">ERR / 500</p>
				<h1 className="status-title">Page could not be loaded.</h1>
				<p className="status-copy">
					The request was interrupted. Try again — if it keeps failing, come
					back in a moment.
				</p>
				<div className="status-actions">
					<button
						className="btn btn-signal"
						type="button"
						onClick={() => void router.invalidate()}
					>
						Try again
					</button>
					<a className="btn btn-default" href="/">
						Back to home
					</a>
				</div>
			</section>
		</div>
	);
}
