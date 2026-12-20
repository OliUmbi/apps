import { m } from "@oliumbi/i18n/messages";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getProfile } from "../server/profile.functions";
import { NotificationPreferences } from "./notifications/notification-preferences";
import { ProfileDetailsForm } from "./profile/profile-details-form";
import { ProfilePasswordForm } from "./profile/profile-password-form";
import { Alert } from "./ui/alert";
import { Button } from "./ui/button";
import { LoadingState } from "./ui/loading";
import { PageHeader } from "./ui/page-header";

export function ProfileView() {
	const get = useServerFn(getProfile);
	const profile = useQuery({ queryKey: ["profile"], queryFn: () => get() });
	return (
		<div className="grid gap-6 w-full">
			<PageHeader
				kicker={m.studio_personal_workspace()}
				title={m.studio_my_profile()}
				description={m.studio_profile_description()}
			/>
			{profile.isPending ? <LoadingState rows={4} /> : null}
			{profile.isError ? (
				<Alert>
					<span>{m.error_generic()}</span>
					<Button size="sm" onClick={() => void profile.refetch()}>
						{m.retry()}
					</Button>
				</Alert>
			) : null}
			{profile.data ? (
				<div className="grid gap-6">
					<div className="grid grid-cols-2 items-start gap-6 max-md:grid-cols-1">
						<ProfileDetailsForm
							key={profile.data.account.id}
							account={profile.data.account}
						/>
						<ProfilePasswordForm />
					</div>
					<NotificationPreferences accountId={profile.data.account.id} />
				</div>
			) : null}
		</div>
	);
}
