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

  // ---------------- AD CS (extended) ----------------
  'adcs-pass-the-certificate': {
    why: 'A client-auth certificate is sufficient to request a Kerberos TGT via PKINIT; the TGT then yields the account\u2019s NT hash through UnPAC-the-hash, so the cert is a password-independent key that survives password resets.',
    detection: 'PKINIT pre-authentication (4768 with a certificate) for an account that normally uses passwords, often from an unusual host — a high-fidelity AD CS abuse signal.',
    tags: ['adcs', 'ad', 'pkinit', 'credential-theft'],
  },
  'adcs-shadow-credentials': {
    why: 'Writing to a target\u2019s msDS-KeyCredentialLink adds an alternate certificate credential (Key Trust), letting you PKINIT as that account without touching its password — any GenericWrite/WriteProperty becomes full takeover.',
    detection: 'LDAP writes to msDS-KeyCredentialLink (4662 on the object) followed by PKINIT auth; Microsoft/Whisker-style key additions are the tell.',
    tags: ['adcs', 'ad', 'acl-abuse', 'takeover'],
  },

  // ---------------- FTP (extended) ----------------
  'ftp-nmap-scripts': {
    why: 'NSE scripts fingerprint the exact daemon and probe for known backdoors (vsftpd 2.3.4, ProFTPD mod_copy) and bounce support, turning a banner into a concrete CVE path.',
    detection: 'Scripted probes and crafted commands beyond a normal login; IDS signatures exist for the classic backdoor trigger strings.',
    tags: ['ftp', 'enumeration', 'cve'],
  },
  'ftp-recursive-download': {
    why: 'Anonymous or weak-cred FTP roots frequently expose source, backups, and dotfiles (.env, id_rsa) that hold reusable secrets — mirroring them enables offline credential hunting.',
    detection: 'A single client pulling the entire tree in one burst — classic data-staging/exfil volume from one source.',
    tags: ['ftp', 'loot', 'credential-hunting'],
  },

  // ---------------- SSH (extended) ----------------
  'ssh-crack-key': {
    why: 'An encrypted private key is only as strong as its passphrase; ssh2john extracts a crackable hash so a weak passphrase is recovered offline, turning a looted key file into working access.',
    detection: 'Entirely offline — invisible to the target. The subsequent successful key login is the only server-side artifact.',
    tags: ['ssh', 'cracking', 'offline'],
  },

  // ---------------- Windows PrivEsc (extended) ----------------
  'win-always-install-elevated': {
    why: 'When AlwaysInstallElevated is 1 in both HKLM and HKCU, the Windows Installer runs any MSI as SYSTEM, so a crafted MSI from a standard user escalates directly.',
    detection: 'Msiexec installing an unsigned MSI from a user-writable path, spawning a child process as SYSTEM — anomalous installer parentage (event 1040/11707).',
    tags: ['windows', 'privesc', 'misconfig'],
  },

  // ---------------- Kerberos (extended) ----------------
  'kerb-timeroast': {
    why: 'W32Time\u2019s MS-SNTP authenticates replies with an MD5 digest keyed on a computer account\u2019s RC4 NT hash; querying by RID over UDP/123 returns crackable digests with zero credentials.',
    detection: 'A spray of MS-SNTP authenticated time requests across many RIDs from one host over UDP/123 — unusual against a DC and rarely monitored.',
    tags: ['kerberos', 'ad', 'pre-auth', 'roasting'],
  },

  // ---------------- LDAP (extended) ----------------
  'ldap-laps-dump': {
    why: 'LAPS stores each machine\u2019s randomized local-admin password in the ms-Mcs-AdmPwd attribute; any principal granted read rights can pull cleartext local admin passwords straight from AD.',
    detection: 'LDAP reads of ms-Mcs-AdmPwd (4662 with the LAPS attribute GUID) by a non-admin principal — a precise over-permissioned-read indicator.',
    tags: ['ldap', 'ad', 'laps', 'credential-theft'],
  },

  // ---------------- BloodHound ----------------
  'bloodhound-python-ingest': {
    why: 'One set of domain creds can read the directory\u2019s users, groups, ACLs, sessions, and trusts over LDAP/SMB; collecting it all builds the graph that reveals non-obvious privilege paths.',
    detection: 'Bulk LDAP queries and SMB session enumeration (NetSessionEnum) across many hosts from one source in a short window.',
    tags: ['ad', 'bloodhound', 'enumeration'],
  },
  'bloodhound-sharphound-ingest': {
    why: 'Run from a domain host, SharpHound gathers session and local-group data that remote collection misses, completing the attack graph with who-is-logged-on-where.',
    detection: 'SharpHound\u2019s signature burst of LDAP + SAMR + NetSessionEnum/NetLocalGroup calls fanned across the domain; EDR flags the collector itself.',
    tags: ['ad', 'bloodhound', 'enumeration'],
  },
  'bloodhound-high-value-cypher': {
    why: 'BloodHound models AD as a graph, so Cypher shortest-path queries turn a mesh of rights into a concrete chain from your foothold to Domain Admin, DCSync, or unconstrained delegation.',
    detection: 'Purely offline analysis of already-collected data — no target-side footprint.',
    tags: ['ad', 'bloodhound', 'analysis'],
  },
  'bloodhound-genericall-abuse': {
    why: 'GenericAll/WriteDacl over an object is effectively ownership: you can reset its password, add it to a group, or write shadow credentials — converting an ACL edge into account takeover.',
    detection: 'Password resets (4724), group membership changes (4728/4732/4756), or DACL writes (4662/5136) by an account that has no business making them.',
    tags: ['ad', 'acl-abuse', 'privesc'],
  },

  // ---------------- Kerberos Tickets ----------------
  'kerb-silver-ticket-impacket': {
    why: 'A service\u2019s own account hash can sign a TGS for that service, so a forged Silver Ticket grants access to CIFS/HTTP/MSSQL without ever contacting the DC — no DC-side logging of the request.',
    detection: 'Service access with no preceding TGS-REQ at the DC; ticket anomalies (lifetime, PAC) on the target service are the main tell.',
    tags: ['kerberos', 'ad', 'forgery', 'persistence'],
  },
  'kerb-silver-ticket-mimikatz': {
    why: 'Mimikatz forges the TGS in memory and injects it into the current logon session, so access to the target service happens entirely with an attacker-minted ticket.',
    detection: 'kerberos::ptt / in-memory ticket injection is an LSASS-interaction red flag; forged-PAC mismatches surface on the service.',
    tags: ['kerberos', 'ad', 'forgery', 'ptt'],
  },
  'kerb-golden-ticket-impacket': {
    why: 'The krbtgt key signs every TGT, so possessing it lets you forge a TGT for any user with arbitrary group SIDs — total, long-lived domain compromise independent of password changes.',
    detection: 'TGTs with anomalous lifetimes or SIDs, and TGS-REQs with no matching AS-REQ; the real fix/detection is krbtgt reuse after a double reset.',
    tags: ['ad', 'kerberos', 'golden-ticket', 'persistence'],
  },
  'kerb-pass-the-ticket-linux': {
    why: 'Kerberos accepts a valid ticket regardless of origin host, so exporting a .ccache into KRB5CCNAME lets Linux tooling (impacket, nxc) act as that identity against domain services.',
    detection: 'Service access from an unexpected (non-domain/Linux) host using a ticket that was never issued to it — source/host mismatch.',
    tags: ['kerberos', 'ad', 'ptt', 'linux'],
  },

  // ---------------- Lateral Movement ----------------
  'lateral-pass-the-hash-smb': {
    why: 'NTLM proves knowledge of the hash, not the password, so a looted NT hash drives SMB/WMI remote execution directly — no cracking required.',
    detection: 'Type-3 NTLM logons (4624) and admin-share/service activity from an unusual source host; repeated use across hosts flags spread.',
    tags: ['ad', 'lateral-movement', 'pth'],
  },
  'lateral-wmiexec-interactive': {
    why: 'WMI executes commands over DCOM/RPC without creating a service or dropping a binary, so it is quieter than PsExec while still giving remote execution with valid creds/hash.',
    detection: 'wmiprvse.exe spawning cmd/powershell children, plus DCOM/RPC traffic on 135 + high ports — a known fileless-execution pattern.',
    tags: ['ad', 'lateral-movement', 'wmi', 'stealth'],
  },
  'lateral-dcom-exec': {
    why: 'Certain DCOM objects (MMC20.Application, ShellWindows) expose methods that launch processes, giving code execution through a trusted COM path that service-creation monitoring misses.',
    detection: 'Office/MMC COM servers spawning shells and outbound DCOM activation on 135 — rare, high-signal when it occurs.',
    tags: ['ad', 'lateral-movement', 'dcom', 'stealth'],
  },
  'lateral-scheduled-tasks': {
    why: 'The task scheduler runs payloads under a chosen account (often SYSTEM) on a remote host, giving reliable execution and a persistence foothold via standard admin RPC.',
    detection: 'Remote task creation (event 4698 / Security + Task Scheduler Operational log) via ATSVC/schtasks from another host.',
    tags: ['ad', 'lateral-movement', 'execution'],
  },

  // ---------------- Domain Persistence ----------------
  'persist-skeleton-key': {
    why: 'Patching LSASS on the DC adds a master password accepted alongside every account\u2019s real password, so the attacker can authenticate as anyone until the DC reboots.',
    detection: 'Mimikatz misc::skeleton touches LSASS on a DC (a severe red flag); logons succeeding with a known skeleton password. Reboot clears it.',
    tags: ['ad', 'persistence', 'lsass'],
  },
  'persist-adminsdholder': {
    why: 'SDProp re-stamps the AdminSDHolder ACL onto all protected groups hourly, so a backdoor ACE added there silently re-grants the attacker rights over Domain Admins every 60 minutes.',
    detection: 'DACL writes to CN=AdminSDHolder (4662/5136) and unexpected ACEs reappearing on protected objects after SDProp runs.',
    tags: ['ad', 'persistence', 'acl-backdoor'],
  },
  'persist-dsrm-sync': {
    why: 'The DC\u2019s local DSRM admin can be synced to a known password and allowed network logon, giving a stealthy local-admin backdoor on the DC that survives domain password changes.',
    detection: 'Registry change to DsrmAdminLogonBehavior and DSRM-account network logons (4624) on a DC — both highly abnormal.',
    tags: ['ad', 'persistence', 'dc-backdoor'],
  },
  'persist-sid-history': {
    why: 'A token includes SIDs from sIDHistory, so injecting the Domain Admins SID (…-512) into a low-priv account grants DA rights invisibly without group membership.',
    detection: 'sIDHistory modified on a normal user (4765/4766, or 5136 on the attribute) — SID history additions outside a real migration are suspect.',
    tags: ['ad', 'persistence', 'sid-history'],
  },

  // ---------------- Delegation & RBCD ----------------
  'delegation-find-accounts': {
    why: 'Delegation lets one account act for others; unconstrained/constrained/RBCD flags on accounts mark pre-built impersonation paths, so enumerating them finds the shortest route to privileged tickets.',
    detection: 'Targeted LDAP queries for userAccountControl delegation bits and msDS-AllowedToDelegateTo — reconnaissance, low on its own.',
    tags: ['ad', 'delegation', 'enumeration'],
  },
  'delegation-rbcd-attack': {
    why: 'Writing msDS-AllowedToActOnBehalfOfOtherIdentity on a target to a machine account you control lets S4U impersonate any user to that host — a WriteProperty becomes local admin.',
    detection: 'A new machine account (4741) plus a write to msDS-AllowedToActOnBehalfOfOtherIdentity (5136), then S4U ticket requests at the DC.',
    tags: ['ad', 'delegation', 'rbcd', 'privesc'],
  },
  'delegation-s4u-impersonate': {
    why: 'Constrained delegation with protocol transition (S4U2Self + S4U2Proxy) lets a service request a ticket for any user to its allowed SPN, so a compromised delegated account impersonates Domain Admin.',
    detection: 'S4U2Self/S4U2Proxy TGS exchanges (4769) where the requester impersonates a privileged user it never interacts with normally.',
    tags: ['ad', 'delegation', 'kerberos', 'impersonation'],
  },

  // ---------------- Advanced AD (coercion / relay / CVEs) ----------------
  'ad-responder-llmnr': {
    why: 'When DNS fails, Windows falls back to LLMNR/NBT-NS broadcasts; answering them makes victims authenticate to you, yielding NetNTLMv2 hashes to crack or relay.',
    detection: 'Rogue LLMNR/NBT-NS responses on the subnet; defenders plant honey-names and alert on any answer (LLMNR should be off).',
    tags: ['ad', 'poisoning', 'relay', 'netntlm'],
  },
  'ad-nopac-exploit': {
    why: 'CVE-2021-42278/42287 abuse sAMAccountName spoofing so a renamed machine account yields a TGS as the DC, escalating from any domain user to DA without admin rights (unpatched DCs).',
    detection: 'Machine account sAMAccountName changes (4781/4662) and TGS requests resolving to the DC name — the patched KDC rejects the mismatch.',
    tags: ['ad', 'cve', 'privesc'],
  },
  'ad-petitpotam-adcs': {
    why: 'MS-EFSRPC coercion forces the DC to authenticate to you; relaying that NTLM to AD CS Web Enrollment issues a DC certificate, which PKINIT turns into the DC\u2019s TGT (ESC8).',
    detection: 'Unexpected EFSRPC calls to a DC and NTLM relay to the CA HTTP enrollment endpoint; a DC-account cert request from an odd host is the giveaway.',
    tags: ['ad', 'coercion', 'ntlm-relay', 'adcs'],
  },
};

export function getLearningNote(stepId: string): LearningNote | undefined {
  return LEARNING_NOTES[stepId];
}
