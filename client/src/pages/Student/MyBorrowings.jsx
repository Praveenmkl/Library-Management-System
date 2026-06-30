import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useBorrowings } from '../../context/BorrowingsContext';
import DataTable from '../../components/DataTable/DataTable';
import { BookOpen, CheckCircle2, Plus, Library, AlertCircle } from 'lucide-react';
import './MyBorrowings.css';

export default function MyBorrowings() {
  const { user } = useAuth();
  const { getUserBorrowings, returnBook, borrowingsLoading, borrowingsError } = useBorrowings();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');
  const [successMsg, setSuccessMsg] = useState('');

  const myBorrowings = getUserBorrowings();

  const filtered = filter === 'all'
    ? myBorrowings
    : myBorrowings.filter(b => b.status === filter);

  const counts = {
    all:      myBorrowings.length,
    active:   myBorrowings.filter(b => b.status === 'active').length,
    overdue:  myBorrowings.filter(b => b.status === 'overdue').length,
    returned: myBorrowings.filter(b => b.status === 'returned').length,
  };

  const handleReturn = async (borrowing) => {
    const result = await returnBook(borrowing._id);
    if (result.success) {
      setSuccessMsg(`"${borrowing.book?.title}" returned successfully!`);
      setTimeout(() => setSuccessMsg(''), 4000);
    } else {
      alert(result.error || 'Failed to return book');
    }
  };

  const columns = [
    {
      key: 'book',
      label: 'Book',
      render: (val, row) => (
        <div
          className="borrowing-book-cell"
          onClick={() => navigate(`/student/books/${val?._id}`)}
          style={{ cursor: 'pointer' }}
        >
          <div
            className="borrowing-book-cover"
            style={{ background: `linear-gradient(135deg, ${val?.coverColor}, ${val?.coverColor}99)` }}
          >
            <BookOpen size={16} strokeWidth={1.75} color="rgba(255,255,255,0.85)" />
          </div>
          <div>
            <p className="borrowing-book-title">{val?.title}</p>
            <p className="borrowing-book-author">{val?.author}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'issueDate',
      label: 'Issue Date',
      sortable: true,
      render: (v) => fmtDate(v),
    },
    {
      key: 'dueDate',
      label: 'Due Date',
      sortable: true,
      render: (v, row) => {
        const overdue = row.status !== 'returned' && new Date(v) < new Date();
        return (
          <span style={{ color: overdue ? '#ef4444' : undefined, fontWeight: overdue ? 600 : undefined, display: 'flex', alignItems: 'center', gap: 5 }}>
            {fmtDate(v)}
            {overdue && <AlertCircle size={13} strokeWidth={2} color="#ef4444" />}
          </span>
        );
      },
    },
    {
      key: 'returnDate',
      label: 'Return Date',
      render: (v) => v ? fmtDate(v) : <span className="text-muted">—</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (v) => <span className={`status-badge status-${v}`}>{v}</span>,
    },
    {
      key: 'fine',
      label: 'Fine',
      render: (v, row) => {
        let fine = row.fineAmount || 0;
        if (row.status !== 'returned' && new Date(row.dueDate) < new Date()) {
          const daysOverdue = Math.max(1, Math.ceil((new Date() - new Date(row.dueDate)) / (1000 * 60 * 60 * 24)));
          fine = daysOverdue * 20;
        }
        return fine > 0 ? <span style={{ color: '#ef4444', fontWeight: 600 }}>Rs. {fine}</span> : <span className="text-muted">—</span>;
      }
    },
  ];

  return (
    <div className="my-borrowings">
      {borrowingsLoading && (
        <div className="borrowings-loading">
          <div className="loading-spinner" />
          <p>Loading your borrowings...</p>
        </div>
      )}
      {successMsg && (
        <div className="return-success">
          <CheckCircle2 size={15} strokeWidth={2} style={{ display: 'inline', marginRight: 6, verticalAlign: 'middle' }} />
          {successMsg}
        </div>
      )}

      <div className="borrowings-header">
        <div>
          <h2>My Borrowings</h2>
          <p>Track all your borrowed books</p>
        </div>
        <button
          className="browse-more-btn"
          onClick={() => navigate('/student/books')}
        >
          <Plus size={14} strokeWidth={2.5} style={{ display: 'inline', marginRight: 5, verticalAlign: 'middle' }} />
          Browse More Books
        </button>
      </div>

      {myBorrowings.length === 0 ? (
        <div className="borrowings-empty">
          <Library size={52} strokeWidth={1.25} />
          <h3>No borrowings yet</h3>
          <p>You haven't borrowed any books yet.</p>
          <button className="btn-primary" onClick={() => navigate('/student/books')}>
            Browse Book Collection
          </button>
        </div>
      ) : (
        <>
          <div className="borrowing-filters">
            {['all', 'active', 'overdue', 'returned'].map(f => (
              <button
                key={f}
                className={`filter-btn ${filter === f ? 'active' : ''} filter-${f}`}
                onClick={() => setFilter(f)}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
                <span className="filter-count">{counts[f]}</span>
              </button>
            ))}
          </div>

          <DataTable
            columns={columns}
            data={filtered}
            emptyMessage="No borrowings found for this filter"
            actions={(row) =>
              row.status !== 'returned' ? (
                <button className="return-btn" onClick={() => handleReturn(row)}>
                  Return Book
                </button>
              ) : (
                <span className="returned-label">Returned</span>
              )
            }
          />
        </>
      )}
    </div>
  );
}

function fmtDate(d) {
  return new Date(d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
