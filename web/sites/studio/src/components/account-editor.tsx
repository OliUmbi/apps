import { m } from "@oliumbi/i18n/messages";
import type { Account } from "@oliumbi/identity";
import { AccountDetailsForm } from "./accounts/account-details-form";
import { AccountPasswordForm } from "./accounts/account-password-form";
import { AccountPermissions } from "./accounts/account-permissions";
import { NotificationPreferences } from "./notifications/notification-preferences";
import { Button } from "./ui/button";
import { DangerZone } from "./ui/danger-zone";
import { RecordHeader } from "./ui/record-header";

export function AccountEditor({
	account,
	permissions,
	onClose,
	onDelete,
}: {
	account: Account;
	permissions: string[];
	onClose: () => void;
	onDelete: () => void;
}) {
	return (
		<div className="grid w-full gap-6">
			<RecordHeader
				backLabel={m.studio_back_to_accounts()}
				onBack={onClose}
				kicker={m.studio_account_workspace()}
				title={account.name}
				description={m.studio_account_settings()}
			/>
			<div className="grid grid-cols-2 items-start gap-6 max-md:grid-cols-1">
				<AccountDetailsForm account={account} />
				<AccountPermissions accountId={account.id} permissions={permissions} />
				<NotificationPreferences
					accountId={account.id}
					className="col-span-full max-md:col-auto"
				/>
				<AccountPasswordForm accountId={account.id} />
			</div>
			<DangerZone
				title={m.delete_record()}
				description={m.confirm_delete_description()}
				actions={
					<Button variant="danger" onClick={onDelete}>
						{m.delete_record()}
					</Button>
				}
			/>
		</div>
	);
}
