import React from 'react';

const Pagination = ({ currentPage, totalItems, itemsPerPage = 10, onPageChange }) => {
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.75rem',
        padding: '1rem 1.25rem',
        borderTop: '1px solid #e2e8f0',
        background: '#ffffff',
        borderBottomLeftRadius: '16px',
        borderBottomRightRadius: '16px',
      }}
    >
      <span style={{ fontSize: '0.84rem', color: '#64748b' }}>
        Showing {startItem}–{endItem} of {totalItems} items
      </span>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          style={{
            padding: '0.4rem 0.85rem',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            background: currentPage === 1 ? '#f8fafc' : '#ffffff',
            color: currentPage === 1 ? '#94a3b8' : '#1e293b',
            fontSize: '0.82rem',
            fontWeight: 600,
            cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
            fontFamily: 'inherit',
          }}
        >
          ← Prev
        </button>

        {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            style={{
              minWidth: '32px',
              height: '32px',
              padding: '0 0.5rem',
              borderRadius: '8px',
              border: page === currentPage ? '1px solid #12417D' : '1px solid #cbd5e1',
              background: page === currentPage ? '#12417D' : '#ffffff',
              color: page === currentPage ? '#ffffff' : '#1e293b',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          style={{
            padding: '0.4rem 0.85rem',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            background: currentPage === totalPages ? '#f8fafc' : '#ffffff',
            color: currentPage === totalPages ? '#94a3b8' : '#1e293b',
            fontSize: '0.82rem',
            fontWeight: 600,
            cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
            fontFamily: 'inherit',
          }}
        >
          Next →
        </button>
      </div>
    </div>
  );
};

export default Pagination;