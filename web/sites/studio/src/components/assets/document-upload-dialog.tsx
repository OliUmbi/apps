import { Form } from "@base-ui/react/form";
import type { SiteId } from "@oliumbi/contracts";
import { m } from "@oliumbi/i18n/messages";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { FileText } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { uploadAsset } from "../../server/assets.functions";
import { Button } from "../ui/button";
import { DialogPanel, DialogRoot } from "../ui/dialog";
import { FieldRoot } from "../ui/field";
import { FileInput } from "../ui/file-input";
import { InlineFeedback } from "../ui/inline-feedback";
import { SwitchField } from "../ui/switch";
import { TextField } from "../ui/text-field";

export function DocumentUploadDialog({
	open,
	onOpenChange,
	site,
	onUploaded,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	site: SiteId;
	onUploaded: () => void | Promise<void>;
}) {
	const formId = useId();
	const upload = useServerFn(uploadAsset);
	const [file, setFile] = useState<File | null>(null);
	const [visible, setVisible] = useState(false);
	const mutation = useMutation({
		mutationFn: async (input: {
			file: File;
			slug: string;
			visible: boolean;
		}) => {
			const data = new FormData();
			data.set("site", site);
			data.set("kind", "documents");
			data.set("visible", String(input.visible));
			data.set("slug", input.slug);
			data.set("file", input.file);
			return upload({ data });
		},
		onSuccess: async () => {
			await onUploaded();
			onOpenChange(false);
		},
	});

	const resetMutation = mutation.reset;
	useEffect(() => {
		if (!open) {
			setFile(null);
			setVisible(false);
			resetMutation();
		}
	}, [open, resetMutation]);

	return (
		<DialogRoot
			open={open}
			onOpenChange={(next) => {
				if (mutation.isPending) return;
				onOpenChange(next);
			}}
		>
			<DialogPanel
				size="md"
				title={m.studio_document_upload_dialog_title()}
				description={m.studio_document_upload_dialog_description()}
				footer={
					<>
						<Button
							type="button"
							disabled={mutation.isPending}
							onClick={() => onOpenChange(false)}
						>
							{m.cancel()}
						</Button>
						<Button
							type="submit"
							form={formId}
							variant="primary"
							disabled={!file || mutation.isPending}
						>
							{mutation.isPending
								? m.studio_document_uploading()
								: m.studio_document_upload_confirm()}
						</Button>
					</>
				}
			>
				<Form
					id={formId}
					noValidate
					className="grid gap-5"
					onChange={() => {
						if (mutation.isError) mutation.reset();
					}}
					onSubmit={(event) => {
						event.preventDefault();
						if (!file || mutation.isPending) return;
						const slug = String(
							new FormData(event.currentTarget).get("slug") ?? "",
						).trim();
						mutation.mutate({ file, slug, visible });
					}}
				>
					<FieldRoot name="file">
						<FileInput
							label={m.studio_document_file_label()}
							hint={
								file
									? m.studio_image_file_selected({ name: file.name })
									: m.studio_document_file_hint()
							}
							icon={<FileText size={16} aria-hidden="true" />}
							accept="application/pdf"
							disabled={mutation.isPending}
							onSelect={(next) => {
								setFile(next);
								mutation.reset();
							}}
						/>
					</FieldRoot>
					<TextField
						name="slug"
						label={m.studio_assets_document_slug()}
						hint={m.studio_document_slug_hint()}
						pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
						required
						disabled={mutation.isPending}
					/>
					<SwitchField
						name="visible"
						label={m.studio_image_visible_label()}
						description={m.studio_assets_upload_privacy_description()}
						checked={visible}
						onChange={setVisible}
						disabled={mutation.isPending}
					/>
					<InlineFeedback tone="danger" reserve="tall">
						{mutation.isError ? m.studio_document_upload_error() : null}
					</InlineFeedback>
				</Form>
			</DialogPanel>
		</DialogRoot>
	);
}
