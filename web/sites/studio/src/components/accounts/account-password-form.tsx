import { Form } from "@base-ui/react/form";
import { m } from "@oliumbi/i18n/messages";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { KeyRound } from "lucide-react";
import { useRef } from "react";
import { passwordSchema } from "../../model/accounts";
import { changePassword } from "../../server/accounts.functions";
import { Alert } from "../ui/alert";
import { Button } from "../ui/button";
import { validatePassword } from "../ui/field";
import { Panel } from "../ui/panel";
import { TextField } from "../ui/text-field";

export function AccountPasswordForm({ accountId }: { accountId: string }) {
	const formRef = useRef<HTMLFormElement>(null);
	const changeAccountPassword = useServerFn(changePassword);
	const resetPassword = useMutation({
		mutationFn: async (form: FormData) =>
			changeAccountPassword({
				data: {
					id: accountId,
					password: passwordSchema.parse(form.get("password")),
				},
			}),
	});
	return (
		<Panel
			className="col-span-full max-md:col-auto"
			title={m.studio_password_reset()}
			description={m.studio_password_reset_help()}
			icon={KeyRound}
		>
			<Form
				ref={formRef}
				className="grid gap-4"
				onChange={() => {
					if (resetPassword.isSuccess || resetPassword.isError)
						resetPassword.reset();
				}}
				onSubmit={(event) => {
					event.preventDefault();
					if (resetPassword.isPending) return;
					resetPassword.mutate(new FormData(event.currentTarget), {
						onSuccess: () => formRef.current?.reset(),
					});
				}}
			>
				<TextField
					disabled={resetPassword.isPending}
					name="password"
					type="password"
					autoComplete="new-password"
					label={m.studio_new_password()}
					validate={validatePassword}
					required
				/>
				<div className="flex flex-wrap items-start gap-2">
					<Button
						type="submit"
						variant="secondary"
						disabled={resetPassword.isPending}
					>
						{m.studio_change_password()}
					</Button>
				</div>
				<Alert tone={resetPassword.isError ? "error" : "success"}>
					{resetPassword.isError
						? m.error_generic()
						: resetPassword.isSuccess
							? m.studio_password_saved()
							: null}
				</Alert>
			</Form>
		</Panel>
	);
}
