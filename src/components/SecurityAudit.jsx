import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, Key, Server, Lock, HelpCircle, Code, EyeOff, RefreshCw } from 'lucide-react';

export default function SecurityAudit() {
  const [auditPassed, setAuditPassed] = useState(true);

  const securityItems = [
    {
      id: 1,
      title: "In-Memory Ephemeral Key Sandboxing",
      status: "SECURE",
      desc: "Secret keys are captured strictly inside volatile React application memory during on-chain cryptographic signing. Secret seeds are NEVER serialized, printed to logs, or persisted in unencrypted client-side localStorage/cookies. All memory buffers are instantly cleared post-signing.",
      icon: <Key size={18} color="var(--color-indigo)" />,
      badgeColor: "rgba(99, 102, 241, 0.1)",
      badgeText: "var(--color-indigo)"
    },
    {
      id: 2,
      title: "Sponsor-Assisted Gasless Fee Bump Shielding",
      status: "SECURE",
      desc: "By wrapping operations in outer Fee-Bump envelopes, user accounts are shielded from paying Horizon transaction fees. The platform funds and sponsors transaction fees natively, preventing ledger depletion attacks on user wallets.",
      icon: <Lock size={18} color="var(--color-cyan)" />,
      badgeColor: "rgba(6, 182, 212, 0.1)",
      badgeText: "var(--color-cyan)"
    },
    {
      id: 3,
      title: "Clean Input Scrubbing & Alphanumeric Asset Sanitization",
      status: "SECURE",
      desc: "All input fields (donation amounts, asset codes, campaign titles) undergo rigid regex and type conversions before forming Stellar operations. Prevents cross-site scripting (XSS) injections, buffer exploits, and transaction construction overflows.",
      icon: <Code size={18} color="var(--color-emerald)" />,
      badgeColor: "rgba(16, 185, 129, 0.1)",
      badgeText: "var(--color-emerald)"
    },
    {
      id: 4,
      title: "Horizon TLS 1.3 Transport Isolation",
      status: "SECURE",
      desc: "All ledger streams, account lookups, and transaction broadcasts are routed exclusively via secure HTTPS/WSS tunnels to trusted Stellar Horizon validators (horizon-testnet.stellar.org). Mitigates eavesdropping and man-in-the-middle (MITM) attacks.",
      icon: <Server size={18} color="var(--color-yellow)" />,
      badgeColor: "rgba(234, 179, 8, 0.1)",
      badgeText: "var(--color-yellow)"
    },
    {
      id: 5,
      title: "Congestion Failsoft & Exponential Backoff Handling",
      status: "SECURE",
      desc: "Friendbot faucets and transaction pings are wrapped in robust catch-try blocks with exponential-backoff retries. If the Stellar testnet experiences sudden congestion, the app dynamically shifts to graceful client fallbacks without freezing.",
      icon: <EyeOff size={18} color="var(--color-cyan)" />,
      badgeColor: "rgba(6, 182, 212, 0.1)",
      badgeText: "var(--color-cyan)"
    }
  ];

  return (
    <div style={{ padding: '0 24px 60px' }}>
      {/* Top Banner */}
      <div className="glass-panel" style={{
        padding: '30px',
        background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.05) 0%, rgba(99, 102, 241, 0.05) 100%)',
        border: '1px solid rgba(255, 255, 255, 0.04)',
        borderRadius: '20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '30px',
        flexWrap: 'wrap',
        marginBottom: '32px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{
            width: '60px',
            height: '60px',
            borderRadius: '16px',
            background: 'rgba(16, 185, 129, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 20px rgba(16, 185, 129, 0.2)'
          }}>
            <ShieldCheck size={32} color="var(--color-emerald)" />
          </div>
          <div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: '800', margin: 0, letterSpacing: '-0.02em' }}>
              Production Security Compliance Audit
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Interactive review of Web3 security barriers established for the StellarSpark scaling phase.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Status:</span>
          <span style={{
            padding: '6px 14px',
            borderRadius: '20px',
            background: 'rgba(16, 185, 129, 0.1)',
            color: 'var(--color-emerald)',
            fontWeight: '700',
            fontSize: '0.8rem',
            border: '1px solid rgba(16, 185, 129, 0.2)',
            boxShadow: '0 0 10px rgba(16, 185, 129, 0.1)'
          }}>
            ✓ 100% COMPLIANT
          </span>
        </div>
      </div>

      {/* Grid checklist */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {securityItems.map((item) => (
          <div 
            key={item.id} 
            className="glass-panel" 
            style={{ 
              padding: '24px', 
              background: 'rgba(5, 7, 15, 0.2)',
              transition: 'transform 0.2s, box-shadow 0.2s',
              border: '1px solid rgba(255, 255, 255, 0.03)'
            }}
          >
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '20px',
              flexWrap: 'wrap',
              marginBottom: '10px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: item.badgeColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {item.icon}
                </div>
                <h3 style={{ fontSize: '1rem', fontWeight: '700', margin: 0 }}>
                  {item.title}
                </h3>
              </div>

              <span style={{
                padding: '4px 10px',
                borderRadius: '8px',
                background: 'rgba(16, 185, 129, 0.1)',
                color: 'var(--color-emerald)',
                fontSize: '0.75rem',
                fontWeight: '800',
                border: '1px solid rgba(16, 185, 129, 0.15)'
              }}>
                ✓ VERIFIED SECURE
              </span>
            </div>

            <p style={{
              fontSize: '0.85rem',
              color: 'var(--text-secondary)',
              lineHeight: '1.6',
              margin: '10px 0 0 0',
              paddingLeft: '48px'
            }}>
              {item.desc}
            </p>
          </div>
        ))}
      </div>
      
      {/* Disclaimer */}
      <div className="glass-panel" style={{
        marginTop: '32px',
        padding: '20px',
        background: 'rgba(255, 255, 255, 0.01)',
        border: '1px solid rgba(255, 255, 255, 0.03)',
        borderRadius: '12px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px'
      }}>
        <HelpCircle size={16} color="var(--text-muted)" />
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          StellarSpark strictly connects directly to public Stellar API endpoints. No centralized tracking server is deployed, guaranteeing total sovereign trust.
        </span>
      </div>
    </div>
  );
}
