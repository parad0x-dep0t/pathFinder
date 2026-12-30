// Learning Mode overlay — non-invasive educational layer keyed by playbook step id.
// Rendered inside StepCard when Learn mode is ON. Keeping this separate from the
// generated playbook data means we never have to touch generatedPlaybooks.json.

export interface LearningNote {
  /** Why the technique works — the underlying mechanism. */
  why: string;
  /** What a defender / blue team would observe (telemetry, logs, detection). */
  detection: string;
  /** Short concept tags for quick scanning. */
  tags?: string[];
}

export const LEARNING_NOTES: Record<string, LearningNote> = {
  // ---------------- SMB ----------------
  'smb-version-check': {
    why: 'SMB dialect negotiation and the session-setup response leak the OS build, domain name, and whether message signing is required — all before authentication.',
    detection: 'A burst of SMB negotiate/session-setup packets from one host. Signing-disabled hosts are flagged by the same scan defenders run internally.',
    tags: ['smb', 'fingerprint', 'pre-auth'],
  },
  'smb-null-session': {
    why: 'Legacy Windows defaults allow an anonymous (null) bind to IPC$, which can expose share listings and user data without any credentials.',
    detection: 'Event ID 5140/5145 (share access) tied to an ANONYMOUS LOGON. Noisy and heavily monitored in mature SOCs.',
    tags: ['smb', 'enumeration', 'pre-auth'],
  },
  'smb-rid-brute': {
    why: 'The SAMR/LSA pipe maps sequential RIDs to account names, so cycling RIDs reconstructs the full user list even when direct enumeration is blocked.',
    detection: 'Rapid, sequential SID→name lookups over the LSARPC/SAMR pipe from a single source — an easy anomaly signature.',
    tags: ['smb', 'user-enum', 'rid-cycling'],
  },
  'smb-share-spider': {
    why: 'Readable shares often hold config files, scripts, and backups with hard-coded credentials that were never meant to be world-readable.',
    detection: 'High-volume recursive file reads across many shares in a short window — classic data-staging behaviour.',
    tags: ['smb', 'loot', 'credential-hunting'],
  },
  'smb-pass-spray': {
    why: 'One password tried against many accounts stays under per-account lockout thresholds while still catching weak/reused passwords.',
    detection: 'Many 4625 failed logons across distinct accounts from one source IP in a tight time window — the canonical spray signature.',
    tags: ['smb', 'password-spray', 'noisy'],
  },
  'smb-psexec-shell': {
    why: 'PsExec drops a service binary over ADMIN$ and starts it via the SCM, yielding SYSTEM-level remote execution with valid admin creds.',
    detection: 'Service creation event 7045 for a random-named service, plus 5140 access to ADMIN$. One of the most-alerted lateral-movement patterns.',
    tags: ['smb', 'execution', 'lateral-movement'],
  },

  // ---------------- HTTP ----------------
  'http-whatweb': {
    why: 'Response headers, cookies, and body fingerprints reveal the server, framework, and CMS — mapping the attack surface to known CVEs.',
    detection: 'Passive to the app, but a WAF sees the tool User-Agent and an unusual single request with no browser asset follow-up.',
    tags: ['web', 'fingerprint', 'recon'],
  },
  'http-dir-fuzz': {
    why: 'Web servers return distinguishable status/size for existing vs missing paths, so a wordlist reveals hidden endpoints, backups, and admin panels.',
    detection: 'Hundreds/thousands of 404s from one IP in seconds — trivially rate-limited or WAF-blocked.',
    tags: ['web', 'content-discovery', 'noisy'],
  },
  'http-vhost-fuzz': {
    why: 'One IP can host many sites keyed on the Host header; fuzzing it surfaces internal/dev vhosts not resolvable in public DNS.',
    detection: 'Many requests to the same IP with varying Host headers and identical paths — an unusual header-fuzzing fingerprint.',
    tags: ['web', 'vhost', 'recon'],
  },
  'http-param-fuzz': {
    why: 'Hidden GET/POST parameters change app behaviour (debug, admin, injection sinks); reflected length/behaviour differences reveal them.',
    detection: 'Repeated requests to one endpoint with rotating parameter names — anomalous versus normal user traffic.',
    tags: ['web', 'parameters', 'fuzzing'],
  },

  // ---------------- Kerberos ----------------
  'kerb-userenum': {
    why: 'The KDC replies differently for valid vs invalid principals (and pre-auth state), so AS-REQ probing confirms usernames without a password.',
    detection: 'A flood of 4768 (TGT request) events with KDC pre-auth failures across many names from one host.',
    tags: ['kerberos', 'user-enum', 'pre-auth'],
  },
  'kerb-asreproast': {
    why: 'Accounts with pre-authentication disabled return an AS-REP encrypted with the user key, which is crackable offline for the password.',
    detection: '4768 requests with encryption downgrade / no pre-auth for roastable accounts. Honeypot accounts are a common trap here.',
    tags: ['kerberos', 'offline-crack', 'asrep'],
  },
  'kerb-roast-spn': {
    why: 'Any authenticated user can request a service ticket (TGS) for an SPN; the ticket is encrypted with the service account hash and cracks offline.',
    detection: '4769 TGS requests for many SPNs, often with RC4 (type 0x17) downgrade — the standard Kerberoasting alert.',
    tags: ['kerberos', 'offline-crack', 'spn'],
  },
  'kerb-pass-the-ticket': {
    why: 'Kerberos trusts a valid TGT/TGS regardless of where it is used, so an exported ticket injected into a new session grants that identity.',
    detection: 'Ticket use from an unexpected host/IP, logon type mismatches, and TGTs appearing without a preceding AS-REQ from that host.',
    tags: ['kerberos', 'lateral-movement', 'ptt'],
  },

  // ---------------- LDAP ----------------
  'ldap-root-dse': {
    why: 'The RootDSE is readable anonymously by design and exposes naming contexts, domain/forest functional level, and DC hostnames.',
    detection: 'Anonymous LDAP bind (389) followed by a base-scope RootDSE query — low signal but logged on hardened DCs.',
    tags: ['ldap', 'ad-recon', 'anonymous'],
  },
  'ldap-anon-dump': {
    why: 'Misconfigured directories permit anonymous subtree reads, dumping users, groups, and attributes that seed every later AD attack.',
    detection: 'Large anonymous LDAP search returning the full directory — an abnormal, high-volume query pattern.',
    tags: ['ldap', 'ad-recon', 'anonymous'],
  },
  'ldap-user-descriptions': {
    why: 'Admins historically stash passwords in the user "description"/"info" fields, which are readable by any authenticated user.',
    detection: 'Targeted LDAP queries filtering on description attributes — subtle, often missed without attribute-level auditing.',
    tags: ['ldap', 'credential-hunting', 'ad'],
  },
  'ldap-bloodhound-collect': {
    why: 'BloodHound ingests LDAP + session data to graph attack paths (ACLs, group nesting, delegation) that are invisible when viewed one object at a time.',
    detection: 'Mass LDAP enumeration plus SMB session/loggedon queries across many hosts — the SharpHound/collector signature.',
    tags: ['ad', 'graph', 'attack-path'],
  },

  // ---------------- SSH ----------------
  'ssh-banner-auth': {
    why: 'The SSH banner and auth-method list reveal version (→ CVEs) and whether password, key, or keyboard-interactive auth is permitted.',
    detection: 'A connect that negotiates then disconnects before auth — benign-looking but visible in auth logs as an aborted session.',
    tags: ['ssh', 'fingerprint', 'recon'],
  },
  'ssh-pass-spray': {
    why: 'SSH often lacks lockout, so spraying one password across users catches weak credentials with low risk of locking accounts.',
    detection: 'Many "Failed password" entries in auth.log/journald from one IP — fail2ban and SOC rules key on exactly this.',
    tags: ['ssh', 'password-spray', 'noisy'],
  },
  'ssh-key-login': {
    why: 'A recovered private key authenticates without a password; key-based auth is trusted and rarely alerted on.',
    detection: 'Accepted publickey logon — blends in unless the source IP or key fingerprint is unexpected for that account.',
    tags: ['ssh', 'access', 'keys'],
  },

  // ---------------- FTP ----------------
  'ftp-anon-netexec': {
    why: 'Anonymous FTP is a legacy default that can expose uploads, backups, and web roots without authentication.',
    detection: 'USER anonymous logins in FTP logs — low volume and easy to spot if anonymous access is supposed to be off.',
    tags: ['ftp', 'anonymous', 'enumeration'],
  },
  'ftp-bruteforce-hydra': {
    why: 'Plaintext FTP auth with no lockout lets a wordlist attack recover credentials quickly.',
    detection: 'Rapid repeated 530 login failures from one source — trivial to rate-limit and alert on.',
    tags: ['ftp', 'bruteforce', 'noisy'],
  },

  // ---------------- Linux PrivEsc ----------------
  'linux-sudo-check': {
    why: 'Misconfigured sudo rules (NOPASSWD, wildcards, GTFOBins-able binaries) let an unprivileged user run commands as root.',
    detection: 'sudo invocations are logged; unusual binaries run via sudo or repeated "sudo -l" are detectable with auditd.',
    tags: ['linux', 'privesc', 'sudo'],
  },
  'linux-suid-bins': {
    why: 'SUID binaries run as their owner (often root); a GTFOBins-listed SUID binary can be coerced into spawning a root shell.',
    detection: 'auditd/execve logs show a non-root user executing a SUID binary that then spawns a shell — a strong escalation signal.',
    tags: ['linux', 'privesc', 'suid'],
  },
  'linux-docker-escape': {
    why: 'Membership in the docker group is root-equivalent: you can mount the host filesystem into a container and chroot into it as root.',
    detection: 'docker run with a host bind-mount of "/" from an interactive user — a high-fidelity container-escape indicator.',
    tags: ['linux', 'privesc', 'container-escape'],
  },
  'linux-caps-check': {
    why: 'File capabilities (e.g. cap_setuid) grant slices of root power to specific binaries that can then be abused for a full root shell.',
    detection: 'Rare in baseline; execution of a capability-bearing binary followed by a UID change is auditable.',
    tags: ['linux', 'privesc', 'capabilities'],
  },

  // ---------------- Windows PrivEsc ----------------
  'win-privs-triage': {
    why: 'Token privileges like SeImpersonate/SeBackup/SeDebug are frequently abusable for SYSTEM; triage decides the escalation path.',
    detection: 'whoami /priv itself is passive, but the follow-on abuse (token impersonation, LSASS access) is what EDR flags.',
    tags: ['windows', 'privesc', 'tokens'],
  },
  'win-godpotato-exploit': {
    why: 'SeImpersonatePrivilege lets a process impersonate a more-privileged token coerced from a local RPC/COM service, reaching SYSTEM.',
    detection: 'Named-pipe/COM coercion plus a token-impersonation chain ending in a SYSTEM process — a well-known EDR detection.',
    tags: ['windows', 'privesc', 'potato'],
  },
  'win-unquoted-services': {
    why: 'An unquoted service path with spaces lets Windows execute an attacker-planted binary earlier in the path, run as the service account.',
    detection: 'A new executable appearing in a service path directory and service restart (7036/7045) events.',
    tags: ['windows', 'privesc', 'services'],
  },

  // ---------------- AD CS / AD ----------------
  'adcs-certipy-find': {
    why: 'Certificate templates with permissive enrollment + client-auth EKU (ESC1-8) let low-priv users obtain certs that authenticate as anyone.',
    detection: 'Enumeration of the CA/templates via LDAP; certificate enrollment spikes and odd SANs are the real detection point.',
    tags: ['adcs', 'ad', 'misconfig'],
  },
  'adcs-esc1-request': {
    why: 'An ESC1 template lets the enrollee specify an arbitrary SAN, so you request a cert as a Domain Admin and authenticate with it.',
    detection: 'Certificate issued (event 4886/4887) with a SAN that mismatches the requester — a high-fidelity ADCS abuse signal.',
    tags: ['adcs', 'ad', 'privesc'],
  },
  'ad-dcsync-dump': {
    why: 'With replication rights, DCSync asks a DC to replicate secrets (via DRSUAPI), extracting NTDS hashes without touching disk.',
    detection: 'DRSUAPI GetNCChanges replication from a non-DC host — one of the strongest AD compromise indicators (4662 on the directory object).',
    tags: ['ad', 'dcsync', 'credential-theft'],
  },
  'ad-pass-the-hash': {
    why: 'NTLM authentication proves knowledge of the hash, not the plaintext, so a stolen NT hash authenticates directly.',
    detection: 'NTLM logons (4624 type 3) with the same account from unusual hosts; mismatched logon patterns flag PtH.',
    tags: ['ad', 'lateral-movement', 'pth'],
  },
};

export function getLearningNote(stepId: string): LearningNote | undefined {
  return LEARNING_NOTES[stepId];
}
