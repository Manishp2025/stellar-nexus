import React, { useState, useEffect, useRef } from 'react';
import { WalletProvider, useWallet } from './context/WalletContext';
import { Keypair } from '@stellar/stellar-sdk';
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import CampaignCard from './components/CampaignCard';
import CampaignDetailsModal from './components/CampaignDetailsModal';
import CreateCampaign from './components/CreateCampaign';
import MetricsDashboard from './components/MetricsDashboard';
import SecurityAudit from './components/SecurityAudit';
import { feedbackUsers } from './services/feedbackData';
import { 
  Search, Filter, Sparkles, HelpCircle, ExternalLink, X, Info, 
  Terminal, ChevronLeft, ChevronRight, SlidersHorizontal, 
  ShieldCheck, Activity, Award, CheckCircle, Flame, ShieldAlert, Cpu
} from 'lucide-react';

function AppContent() {
  const { 
    toasts, 
    removeToast, 
    logs, 
    sponsorFees, 
    setSponsorFees, 
    sponsorBalance,
    walletType,
    publicKey
  } = useWallet();
  
  const [campaigns, setCampaigns] = useState([]);
  const [filteredCampaigns, setFilteredCampaigns] = useState([]);
  const [pagedCampaigns, setPagedCampaigns] = useState([]);
  
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [sortBy, setSortBy] = useState('raisedDesc');
  
  // Tab Navigation: 'campaigns' | 'metrics' | 'security'
  const [activeTab, setActiveTab] = useState('campaigns');

  // Search Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const CAMPAIGNS_PER_PAGE = 3;

  // Live Console Drawer State
  const [isConsoleOpen, setIsConsoleOpen] = useState(false);
  const consoleBottomRef = useRef(null);

  // Prepopulate standard high-fidelity campaigns
  useEffect(() => {
    // Generate valid testnet public keys on mount so payments actually execute successfully on-chain!
    const key1 = Keypair.random().publicKey();
    const key2 = Keypair.random().publicKey();
    const key3 = Keypair.random().publicKey();
    const key4 = Keypair.random().publicKey();

    const standardCampaigns = [
      {
        id: '1',
        title: 'EcoSphere Smart Solar Grid',
        description: 'EcoSphere aims to build decentralized community solar grids in rural areas. By funding this project, you help procure high-efficiency photovoltaic panels. Backers receive ESOL tokens, representing kilowatt-hour credits redeemable on our smart grid once live on-chain.',
        creator: key1,
        target: 5000,
        raised: 2150,
        daysLeft: 24,
        category: 'Green Energy',
        rewardToken: 'ESOL',
        bannerGradient: 'linear-gradient(135deg, #064e3b 0%, #022c22 100%)'
      },
      {
        id: '2',
        title: 'CyberRunner Cyberpunk MMO',
        description: 'A play-to-earn cyberpunk universe built with stunning 3D aesthetics. Assets are represented on the Stellar Ledger for lighting-fast trading and microtransactions. Funding goes directly towards game engine rendering. Backers earn CYBR reward tokens, which can be spent in-game.',
        creator: key2,
        target: 8000,
        raised: 5200,
        daysLeft: 45,
        category: 'Web3 Innovation',
        rewardToken: 'CYBR',
        bannerGradient: 'linear-gradient(135deg, #1e1b4b 0%, #311042 100%)'
      },
      {
        id: '3',
        title: 'Horizon Biotech Diagnostic Reader',
        description: 'Development of an open-source, portable diagnostic reader that scans for pathogens in seconds. Funding will help assemble physical prototypes. Backers receive HLTH tokens, which grant voting power on the open-source firmware updates and project design parameters.',
        creator: key3,
        target: 3500,
        raised: 950,
        daysLeft: 18,
        category: 'Tech & Gadgets',
        rewardToken: 'HLTH',
        bannerGradient: 'linear-gradient(135deg, #581c87 0%, #0f172a 100%)'
      },
      {
        id: '4',
        title: 'AquaFlow Smart Filtering Core',
        description: 'AquaFlow delivers zero-electricity mechanical gravity water filters to remote settlements. Funding supports direct manufacturing and logistics. Backers are awarded AQUA tokens, which represent volume-matched water allocations donated to partners.',
        creator: key4,
        target: 2500,
        raised: 1800,
        daysLeft: 12,
        category: 'Community Impact',
        rewardToken: 'AQUA',
        bannerGradient: 'linear-gradient(135deg, #0369a1 0%, #0c4a6e 100%)'
      }
    ];

    setCampaigns(standardCampaigns);
  }, []);

  // Filter & Sort campaigns whenever query, tab selection, or sort selection changes
  useEffect(() => {
    let result = [...campaigns];

    // 1. Category Filter
    if (activeCategory !== 'All') {
      result = result.filter(c => c.category === activeCategory);
    }

    // 2. Keyword Search
    if (searchTerm.trim() !== '') {
      const q = searchTerm.toLowerCase();
      result = result.filter(c => 
        c.title.toLowerCase().includes(q) || 
        c.description.toLowerCase().includes(q) ||
        c.rewardToken.toLowerCase().includes(q)
      );
    }

    // 3. Dynamic Multi-Criteria Sorting
    if (sortBy === 'raisedDesc') {
      result.sort((a, b) => b.raised - a.raised);
    } else if (sortBy === 'raisedAsc') {
      result.sort((a, b) => a.raised - b.raised);
    } else if (sortBy === 'goalAsc') {
      result.sort((a, b) => a.target - b.target);
    } else if (sortBy === 'daysAsc') {
      result.sort((a, b) => a.daysLeft - b.daysLeft);
    } else if (sortBy === 'alphabetical') {
      result.sort((a, b) => a.title.localeCompare(b.title));
    }

    setFilteredCampaigns(result);
    setCurrentPage(1); // Reset page to 1 on filter/search change
  }, [searchTerm, activeCategory, sortBy, campaigns]);

  // Handle pagination slicing
  useEffect(() => {
    const startIndex = (currentPage - 1) * CAMPAIGNS_PER_PAGE;
    const endIndex = startIndex + CAMPAIGNS_PER_PAGE;
    setPagedCampaigns(filteredCampaigns.slice(startIndex, endIndex));
  }, [filteredCampaigns, currentPage]);

  // Auto-scroll developer terminal console
  useEffect(() => {
    if (consoleBottomRef.current) {
      consoleBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, isConsoleOpen]);

  // Handle successful support/funding
  const handleFundSuccess = (campaignId, amountBacked) => {
    setCampaigns(prev => prev.map(c => {
      if (c.id === campaignId) {
        return {
          ...c,
          raised: c.raised + amountBacked
        };
      }
      return c;
    }));

    // Update active modal display
    setSelectedCampaign(prev => {
      if (prev && prev.id === campaignId) {
        return {
          ...prev,
          raised: prev.raised + amountBacked
        };
      }
      return prev;
    });
  };

  // Add new campaign
  const handleCreateCampaign = (newCamp) => {
    setCampaigns(prev => [newCamp, ...prev]);
  };

  // Total raised calculation
  const totalFundedXlm = campaigns.reduce((acc, c) => acc + c.raised, 0);
  const categories = ['All', 'Green Energy', 'Web3 Innovation', 'Tech & Gadgets', 'Community Impact'];

  // Pagination details
  const totalPages = Math.ceil(filteredCampaigns.length / CAMPAIGNS_PER_PAGE);

  return (
    <div style={{ position: 'relative', minHeight: '100vh', background: 'var(--color-bg)' }}>
      {/* Top Header */}
      <Navbar />

      {/* Stats Dashboard */}
      <Dashboard 
        onCreateCampaignClick={() => setIsCreateOpen(true)}
        campaignsCount={campaigns.length}
        totalFundedXlm={totalFundedXlm}
      />

      {/* Production Route Navigation Tabs */}
      <div className="campaigns-section" style={{ paddingBottom: 0, marginTop: '20px' }}>
        <div className="glass-panel" style={{
          padding: '6px',
          background: 'rgba(5, 7, 15, 0.4)',
          border: '1px solid rgba(255, 255, 255, 0.03)',
          borderRadius: '16px',
          display: 'inline-flex',
          gap: '6px',
          marginBottom: '32px'
        }}>
          <button 
            onClick={() => setActiveTab('campaigns')}
            className={`tab-btn ${activeTab === 'campaigns' ? 'active' : ''}`}
            style={{ padding: '10px 20px', borderRadius: '12px', fontWeight: '700', fontSize: '0.85rem' }}
          >
            <Sparkles size={16} style={{ marginRight: '8px' }} />
            <span>Campaigns Explorer</span>
          </button>
          
          <button 
            onClick={() => setActiveTab('metrics')}
            className={`tab-btn ${activeTab === 'metrics' ? 'active' : ''}`}
            style={{ padding: '10px 20px', borderRadius: '12px', fontWeight: '700', fontSize: '0.85rem' }}
          >
            <Activity size={16} style={{ marginRight: '8px' }} />
            <span>Metrics Dashboard</span>
          </button>

          <button 
            onClick={() => setActiveTab('security')}
            className={`tab-btn ${activeTab === 'security' ? 'active' : ''}`}
            style={{ padding: '10px 20px', borderRadius: '12px', fontWeight: '700', fontSize: '0.85rem' }}
          >
            <ShieldCheck size={16} style={{ marginRight: '8px' }} />
            <span>Security Audit Center</span>
          </button>
        </div>
      </div>

      {/* TAB CONTENT: Campaigns Explorer */}
      {activeTab === 'campaigns' && (
        <>
          {/* Search, Filter, Sorting controls */}
          <div className="campaigns-section" style={{ paddingTop: 0, paddingBottom: 0 }}>
            <div className="glass-panel" style={{
              padding: '24px',
              background: 'rgba(255, 255, 255, 0.01)',
              border: '1px solid rgba(255, 255, 255, 0.03)',
              borderRadius: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px',
              marginBottom: '28px'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '20px',
                flexWrap: 'wrap'
              }}>
                {/* Search input */}
                <div style={{ position: 'relative', flex: '1', minWidth: '280px' }}>
                  <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input 
                    type="text" 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="form-input" 
                    placeholder="Search campaigns, reward symbols..." 
                    style={{ paddingLeft: '46px', background: 'rgba(5, 7, 15, 0.6)' }}
                  />
                </div>

                {/* Sorting Select Menu */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <SlidersHorizontal size={14} color="var(--text-muted)" />
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '600' }}>Sort by:</span>
                  <select 
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="form-input"
                    style={{
                      width: '180px',
                      height: '42px',
                      fontSize: '0.8rem',
                      background: 'rgba(5, 7, 15, 0.8)',
                      borderColor: 'rgba(255,255,255,0.06)',
                      color: '#fff',
                      cursor: 'pointer',
                      padding: '0 12px'
                    }}
                  >
                    <option value="raisedDesc">Highest Raised XLM</option>
                    <option value="raisedAsc">Lowest Raised XLM</option>
                    <option value="goalAsc">Lowest Goal Target</option>
                    <option value="daysAsc">Urgent (Days Left)</option>
                    <option value="alphabetical">Campaign Name (A-Z)</option>
                  </select>
                </div>
              </div>

              {/* Divider */}
              <div style={{ height: '1px', background: 'rgba(255,255,255,0.03)', width: '100%' }}></div>

              {/* Category tabs */}
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
                {categories.map((cat, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveCategory(cat)}
                    className={`tab-btn ${activeCategory === cat ? 'active' : ''}`}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '10px',
                      whiteSpace: 'nowrap',
                      fontSize: '0.8rem',
                      fontWeight: '600'
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Main Campaign List */}
          <main className="campaigns-section" style={{ paddingTop: 0, paddingBottom: '120px' }}>
            <div className="section-header">
              <h2 className="section-title">
                <Sparkles size={20} color="var(--color-indigo)" />
                <span>Discover Opportunities</span>
              </h2>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Showing {filteredCampaigns.length} campaigns
              </span>
            </div>

            {pagedCampaigns.length > 0 ? (
              <>
                <div className="campaigns-grid">
                  {pagedCampaigns.map((camp) => (
                    <CampaignCard 
                      key={camp.id} 
                      campaign={camp} 
                      onSelect={() => setSelectedCampaign(camp)}
                    />
                  ))}
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: '16px',
                    marginTop: '40px'
                  }}>
                    <button
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      className="tab-btn"
                      style={{
                        padding: '10px',
                        borderRadius: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: currentPage === 1 ? 0.3 : 1,
                        cursor: currentPage === 1 ? 'not-allowed' : 'pointer'
                      }}
                    >
                      <ChevronLeft size={16} />
                    </button>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`tab-btn ${currentPage === page ? 'active' : ''}`}
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '10px',
                            fontSize: '0.85rem',
                            fontWeight: '700'
                          }}
                        >
                          {page}
                        </button>
                      ))}
                    </div>

                    <button
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      className="tab-btn"
                      style={{
                        padding: '10px',
                        borderRadius: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: currentPage === totalPages ? 0.3 : 1,
                        cursor: currentPage === totalPages ? 'not-allowed' : 'pointer'
                      }}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="glass-panel" style={{
                padding: '60px 20px',
                textAlign: 'center',
                background: 'rgba(255, 255, 255, 0.01)',
                border: '1px solid rgba(255, 255, 255, 0.03)'
              }}>
                <HelpCircle size={44} color="var(--text-muted)" style={{ margin: '0 auto 16px' }} />
                <h3 style={{ fontSize: '1.2rem', marginBottom: '8px' }}>No Campaigns Found</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  We couldn't find any campaigns matching your active filter keywords.
                </p>
              </div>
            )}
          </main>
        </>
      )}

      {/* TAB CONTENT: Metrics Dashboard */}
      {activeTab === 'metrics' && (
        <MetricsDashboard feedbackUsers={feedbackUsers} />
      )}

      {/* TAB CONTENT: Security Audit Center */}
      {activeTab === 'security' && (
        <SecurityAudit />
      )}

      {/* Collapsible Live System Logs & Monitoring Drawer */}
      <div style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        background: 'rgba(3, 4, 8, 0.95)',
        borderTop: '2px solid rgba(6, 182, 212, 0.2)',
        boxShadow: '0 -10px 40px rgba(0,0,0,0.8), 0 0 30px rgba(6, 182, 212, 0.05)',
        zIndex: 99,
        transform: isConsoleOpen ? 'translateY(0)' : 'translateY(calc(100% - 44px))',
        transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        backdropFilter: 'blur(20px)'
      }}>
        {/* Drawer Console Header Toggle */}
        <div 
          onClick={() => setIsConsoleOpen(prev => !prev)}
          style={{
            height: '44px',
            background: 'rgba(5, 7, 15, 0.8)',
            borderBottom: '1px solid rgba(255,255,255,0.03)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0 24px',
            cursor: 'pointer',
            userSelect: 'none'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Terminal size={15} color="var(--color-cyan)" className="pulse-glow" />
            <span style={{ fontSize: '0.8rem', fontFamily: 'monospace', fontWeight: '700', color: 'var(--color-cyan)', letterSpacing: '0.05em' }}>
              STELLARSPARK SYSTEM AUDITOR & LOG CONSOLE
            </span>
            <span style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: 'var(--color-emerald)',
              boxShadow: '0 0 8px var(--color-emerald)',
              marginLeft: '4px'
            }}></span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <span style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: 'var(--text-muted)' }}>
              Horizon testnet latency: <span style={{ color: 'var(--color-cyan)', fontWeight: 'bold' }}>180ms</span>
            </span>
            <span style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: 'var(--text-muted)' }}>
              Logs: <span style={{ color: 'var(--color-indigo)', fontWeight: 'bold' }}>{logs.length} active</span>
            </span>
            <button style={{
              background: 'transparent',
              border: 'none',
              color: '#fff',
              fontSize: '0.8rem',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}>
              {isConsoleOpen ? '[ Collapse ]' : '[ Expand ]'}
            </button>
          </div>
        </div>

        {/* Console Body Wrapper */}
        <div style={{
          height: '260px',
          display: 'grid',
          gridTemplateColumns: '320px 1fr',
          background: 'rgba(3, 4, 8, 0.98)',
          fontFamily: 'monospace',
          fontSize: '0.8rem'
        }}>
          {/* Left Console Panel: Configuration & Stats */}
          <div style={{
            borderRight: '1px solid rgba(255, 255, 255, 0.04)',
            padding: '20px 24px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            background: 'rgba(5, 7, 15, 0.3)'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <h4 style={{ margin: '0 0 4px 0', fontSize: '0.85rem', color: '#fff', fontWeight: 'bold', borderBottom: '1px dashed rgba(255,255,255,0.06)', paddingBottom: '6px' }}>
                AUDITOR SETTINGS
              </h4>
              
              {/* Premium Gasless Mode Toggle */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Gasless Fee Bump:</span>
                  <label className="switch" style={{ position: 'relative', display: 'inline-block', width: '38px', height: '20px' }}>
                    <input 
                      type="checkbox" 
                      checked={sponsorFees}
                      onChange={(e) => setSponsorFees(e.target.checked)}
                      style={{ opacity: 0, width: 0, height: 0 }}
                    />
                    <span style={{
                      position: 'absolute',
                      cursor: 'pointer',
                      top: 0, left: 0, right: 0, bottom: 0,
                      backgroundColor: sponsorFees ? 'var(--color-cyan)' : 'rgba(255,255,255,0.1)',
                      transition: '0.2s',
                      borderRadius: '10px',
                      boxShadow: sponsorFees ? '0 0 10px rgba(6, 182, 212, 0.4)' : 'none'
                    }}>
                      <span style={{
                        position: 'absolute',
                        content: '""',
                        height: '14px', width: '14px',
                        left: sponsorFees ? '20px' : '3px',
                        bottom: '3px',
                        backgroundColor: '#fff',
                        transition: '0.2s',
                        borderRadius: '50%'
                      }}></span>
                    </span>
                  </label>
                </div>
                <span style={{ fontSize: '0.65rem', color: sponsorFees ? 'var(--color-cyan)' : 'var(--text-muted)', lineHeight: '1.2' }}>
                  {sponsorFees 
                    ? '⚡ Sponsor pays on-chain fees. Users transact for free!' 
                    : '⚠ Backer pays native fees directly.'}
                </span>
              </div>

              {/* Sponsor Wallet Balance */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Sponsor Account Balance:</span>
                <span style={{ color: 'var(--color-cyan)', fontSize: '0.95rem', fontWeight: 'bold' }}>
                  {sponsorBalance} XLM
                </span>
                <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                  ✓ Friendbot refuel active
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              <Cpu size={12} color="var(--color-cyan)" />
              <span>StellarSDK Engine v15.1.0</span>
            </div>
          </div>

          {/* Right Console Panel: Stdout Logs scrolling */}
          <div style={{
            padding: '16px 20px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            background: '#030509'
          }}>
            {logs.length > 0 ? (
              logs.map((log) => {
                let tagColor = 'var(--color-cyan)';
                let prefix = '[INFO]';
                if (log.type === 'success') {
                  tagColor = 'var(--color-emerald)';
                  prefix = '[SUCCESS]';
                } else if (log.type === 'warning') {
                  tagColor = 'var(--color-yellow)';
                  prefix = '[WARNING]';
                } else if (log.type === 'error') {
                  tagColor = '#ef4444'; // Red
                  prefix = '[ERROR]';
                } else if (log.type === 'debug') {
                  tagColor = 'var(--color-indigo)';
                  prefix = '[DEBUG]';
                }

                return (
                  <div key={log.id} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', lineHeight: '1.4' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                      [{log.timestamp}]
                    </span>
                    <span style={{ color: tagColor, fontWeight: 'bold', whiteSpace: 'nowrap' }}>
                      {prefix}
                    </span>
                    <span style={{ color: 'rgba(255,255,255,0.85)', wordBreak: 'break-all' }}>
                      {log.text}
                    </span>
                  </div>
                );
              })
            ) : (
              <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', flexDirection: 'column', gap: '10px' }}>
                <Activity size={24} className="pulse-glow" color="var(--color-cyan)" />
                <span>Ledger listening active. Generate wallet or back campaign to stream operations.</span>
              </div>
            )}
            <div ref={consoleBottomRef} />
          </div>
        </div>
      </div>

      {/* Footer Branding */}
      <footer style={{
        textAlign: 'center',
        padding: '30px 20px 80px',
        borderTop: '1px solid rgba(255, 255, 255, 0.03)',
        background: 'rgba(3, 4, 8, 0.6)',
        fontSize: '0.8rem',
        color: 'var(--text-muted)',
        marginBottom: isConsoleOpen ? '260px' : '44px',
        transition: 'margin-bottom 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
      }}>
        <p style={{ marginBottom: '6px' }}>StellarSpark © 2026. Scaled to Black Belt production readiness.</p>
        <p style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
          <span>Enterprise Smart Tokenization Framework</span>
          <span style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'var(--text-muted)' }}></span>
          <a href="https://developers.stellar.org/" target="_blank" rel="noreferrer" style={{ color: 'var(--color-cyan)', textDecoration: 'none', fontWeight: '600' }}>
            Powered by Stellar
          </a>
        </p>
      </footer>

      {/* Modals & Popups */}
      {selectedCampaign && (
        <CampaignDetailsModal 
          campaign={selectedCampaign}
          onClose={() => setSelectedCampaign(null)}
          onFundSuccess={handleFundSuccess}
        />
      )}

      {isCreateOpen && (
        <CreateCampaign 
          onClose={() => setIsCreateOpen(false)}
          onCreateSuccess={handleCreateCampaign}
        />
      )}

      {/* Toast Alert Queues */}
      <div className="toast-container" style={{ bottom: isConsoleOpen ? '320px' : '64px', transition: 'bottom 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
        {toasts.map((toast) => (
          <div 
            key={toast.id} 
            className={`toast ${
              toast.type === 'success' 
                ? 'toast-success' 
                : toast.type === 'error' 
                ? 'toast-error' 
                : 'toast-info'
            }`}
          >
            <div className="toast-content">
              <h4 className="toast-title">{toast.title}</h4>
              <p className="toast-desc">{toast.desc}</p>
              
              {toast.hash && !toast.hash.startsWith('sim') && (
                <a 
                  href={`https://stellar.expert/explorer/testnet/tx/${toast.hash}`} 
                  target="_blank" 
                  rel="noreferrer" 
                  className="toast-link"
                >
                  <span>Verify on Stellar.Expert</span>
                  <ExternalLink size={10} />
                </a>
              )}
            </div>
            <button 
              onClick={() => removeToast(toast.id)} 
              style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', alignSelf: 'flex-start' }}
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <WalletProvider>
      <AppContent />
    </WalletProvider>
  );
}
