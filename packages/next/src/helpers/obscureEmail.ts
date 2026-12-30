export function obscureEmail(email: string) {
	const atIndex = email.indexOf('@');
	if (atIndex === -1) return email;
	const local = email.slice(0, atIndex);
	const domain = email.slice(atIndex + 1);
	const visibleLength = Math.floor(local.length / 2);
	return `${local.slice(0, visibleLength)}${'*'.repeat(local.length - visibleLength)}@${domain}`;
}
