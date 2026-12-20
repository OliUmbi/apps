/* Local preview of a file chosen for upload; the image is decorative because
 * the dialog already names the chosen file and collects alt text. */
export function MediaPreview({ src }: { src: string }) {
	return (
		<img
			src={src}
			alt=""
			className="block max-h-56 w-auto max-w-full rounded-sm border border-line object-contain"
		/>
	);
}
