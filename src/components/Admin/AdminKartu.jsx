import React, { useState, useEffect, useCallback } from 'react';
import AdminNavbar from './AdminNavbar';
import { getAdminCardsApi, updateAdminCardVisibilityApi } from '../../services/adminService';
import './AdminPengguna.css';

const AdminKartu = () => {
  const [cards, setCards] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const loadCards = useCallback(async (q = '') => {
    setLoading(true);
    setError('');
    try {
      const data = await getAdminCardsApi(q);
      setCards(data);
    } catch (err) {
      setError(err.message || 'Gagal memuat daftar kartu nama digital.');
      setCards([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCards(search);
  }, [loadCards, search]);

  const handleToggleVisibility = async (card) => {
    try {
      const nextValue = !card.tampilPublik;
      await updateAdminCardVisibilityApi(card.id, nextValue);
      setCards((prev) =>
        prev.map((c) => (c.id === card.id ? { ...c, tampilPublik: nextValue } : c))
      );
    } catch (err) {
      setError(err.message || 'Gagal memperbarui visibilitas kartu.');
    }
  };

  return (
    <div className="admin-page-container">
      <AdminNavbar active="cards" />
      <main className="admin-main-content" style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem 1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#12417D', margin: 0 }}>
              Digital Business Cards Monitoring
            </h1>
            <p style={{ color: '#64748b', margin: '0.25rem 0 0', fontSize: '0.9rem' }}>
              Monitor and moderate public visibility of internal digital business cards.
            </p>
          </div>
          <input
            type="text"
            placeholder="Search name, email, or unit..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            style={{ padding: '0.65rem 1rem', borderRadius: '10px', border: '1px solid #cbd5e1', minWidth: '260px' }}
          />
        </div>

        {error && (
          <div style={{ padding: '0.8rem 1rem', borderRadius: '10px', background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca', marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        <div style={{ background: '#fff', borderRadius: '14px', border: '1px solid #e2e8f0', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ background: '#f8fafc', textAlign: 'left', color: '#475569' }}>
                <th style={{ padding: '0.85rem 1rem' }}>Name</th>
                <th style={{ padding: '0.85rem 1rem' }}>Role / Position</th>
                <th style={{ padding: '0.85rem 1rem' }}>Email</th>
                <th style={{ padding: '0.85rem 1rem' }}>Card Status</th>
                <th style={{ padding: '0.85rem 1rem' }}>Public Visibility</th>
                <th style={{ padding: '0.85rem 1rem' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                    Loading cards...
                  </td>
                </tr>
              ) : cards.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                    No digital business cards found.
                  </td>
                </tr>
              ) : (
                cards.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((card) => (
                  <tr key={card.id} style={{ borderTop: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 600, color: '#0f172a' }}>
                      {card.namaLengkap}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', color: '#475569' }}>
                      {card.jabatan} — {card.instansi}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', color: '#475569' }}>
                      {card.email || '-'}
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span style={{ padding: '0.25rem 0.65rem', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 600, background: card.statusKartu === 'Lengkap' ? '#dcfce7' : '#fef3c7', color: card.statusKartu === 'Lengkap' ? '#166534' : '#92400e' }}>
                        {card.statusKartu}
                      </span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <span style={{ padding: '0.25rem 0.65rem', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 600, background: card.tampilPublik ? '#dbeafe' : '#f1f5f9', color: card.tampilPublik ? '#1e40af' : '#475569' }}>
                        {card.tampilPublik ? 'Visible' : 'Hidden'}
                      </span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <button
                        type="button"
                        onClick={() => handleToggleVisibility(card)}
                        style={{ padding: '0.4rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', color: '#1e293b', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}
                      >
                        {card.tampilPublik ? 'Hide Card' : 'Show Card'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {!loading && cards.length > itemsPerPage && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.85rem 1rem', borderTop: '1px solid #f1f5f9' }}>
              <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
                Page {currentPage} of {Math.ceil(cards.length / itemsPerPage)} ({cards.length} cards)
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  style={{ padding: '0.4rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', color: '#1e293b', cursor: currentPage === 1 ? 'not-allowed' : 'pointer', opacity: currentPage === 1 ? 0.5 : 1 }}
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={currentPage >= Math.ceil(cards.length / itemsPerPage)}
                  onClick={() => setCurrentPage((p) => Math.min(Math.ceil(cards.length / itemsPerPage), p + 1))}
                  style={{ padding: '0.4rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', color: '#1e293b', cursor: currentPage >= Math.ceil(cards.length / itemsPerPage) ? 'not-allowed' : 'pointer', opacity: currentPage >= Math.ceil(cards.length / itemsPerPage) ? 0.5 : 1 }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminKartu;
