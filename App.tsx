import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Book } from './types.js';
import BookTable from './components/BookList.js';
import BookFormModal from './components/BookFormModal.js';
import ConfirmDeleteModal from './components/ConfirmDeleteModal.js';
import { PlusIcon, MenuIcon, CloseIcon, BookIcon as EmptyIcon, ExportIcon, LogoutIcon, LoadingSpinner, InfoIcon } from './components/icons.js';
import { GoogleGenAI } from '@google/genai';
import { auth, db } from './firebase.js';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, query, onSnapshot, addDoc, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import LoginPage from './components/LoginPage.js';
import InfoPage from './components/InfoPage.js';

type SortOption = 'title' | 'author' | 'dateAdded-newest' | 'dateAdded-oldest' | 'rating' | 'copies' | 'price';
type ReadStatusFilter = 'all' | 'read' | 'unread';
type AppView = 'catalog' | 'info';

const sortOptions: { value: SortOption; label: string }[] = [
  { value: 'title', label: 'Title' },
  { value: 'author', label: 'Author & Series' },
  { value: 'rating', label: 'Rating (High to Low)' },
  { value: 'copies', label: 'Copies (High to Low)' },
  { value: 'price', label: 'Price (High to Low)' },
  { value: 'dateAdded-newest', label: 'Newest First' },
  { value: 'dateAdded-oldest', label: 'Oldest First' },
];

const readStatusOptions: { value: ReadStatusFilter; label: string }[] = [
    { value: 'all', label: 'All Books' },
    { value: 'read', label: 'Read' },
    { value: 'unread', label: 'Unread' },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onAddBook: () => void;
  onExport: () => void;
  genres: string[];
  filterGenre: string;
  setFilterGenre: (genre: string) => void;
  sortBy: SortOption;
  setSortBy: (sort: SortOption) => void;
  filterReadStatus: ReadStatusFilter;
  setFilterReadStatus: (status: ReadStatusFilter) => void;
  showFab: boolean;
  setShowFab: (show: boolean) => void;
  onLogout: () => void;
  onShowInfo: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose, onAddBook, onExport, genres, filterGenre, setFilterGenre, sortBy, setSortBy, filterReadStatus, setFilterReadStatus, showFab, setShowFab, onLogout, onShowInfo }) => {
  const sidebarContent = (
    <>
      <div className="flex items-center justify-between p-4 border-b border-slate-200">
        <h1 className="text-2xl font-serif font-bold tracking-tight text-slate-800">Reed-Cat</h1>
        <button onClick={onClose} className="lg:hidden p-1 text-slate-500 hover:text-slate-800" aria-label="Close menu">
          <CloseIcon />
        </button>
      </div>
      <div className="p-4 flex-grow overflow-y-auto">
        <div className="space-y-3">
            <button
            onClick={onAddBook}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-sky-700 text-white rounded-lg hover:bg-sky-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-50 focus:ring-sky-600 transition-colors text-lg font-semibold"
            >
            <PlusIcon />
            Add New Book
            </button>
            <button
            onClick={onExport}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-white text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-50 focus:ring-sky-600 transition-colors text-md font-semibold"
            >
            <ExportIcon />
            Export Catalog
            </button>
        </div>

        <nav className="mt-8 space-y-6">
          <div>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2">Sort By</h2>
            <div className="mt-2 space-y-1">
              {sortOptions.map(option => (
                <button
                  key={option.value}
                  onClick={() => setSortBy(option.value)}
                  className={`w-full text-left px-3 py-2 text-sm rounded-md transition-colors ${sortBy === option.value ? 'bg-sky-100 text-sky-800 font-semibold' : 'text-slate-600 hover:bg-slate-200'}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
           <div>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2">Status</h2>
            <div className="mt-2 space-y-1">
              {readStatusOptions.map(option => (
                <button
                  key={option.value}
                  onClick={() => setFilterReadStatus(option.value)}
                  className={`w-full text-left px-3 py-2 text-sm rounded-md transition-colors capitalize ${filterReadStatus === option.value ? 'bg-sky-100 text-sky-800 font-semibold' : 'text-slate-600 hover:bg-slate-200'}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2">Genres</h2>
            <div className="mt-2 space-y-1 max-h-60 overflow-y-auto">
               {genres.length > 1 ? genres.map(genre => (
                <button
                  key={genre}
                  onClick={() => setFilterGenre(genre)}
                  className={`w-full text-left px-3 py-2 text-sm rounded-md transition-colors capitalize truncate ${filterGenre === genre ? 'bg-sky-100 text-sky-800 font-semibold' : 'text-slate-600 hover:bg-slate-200'}`}
                >
                  {genre === 'all' ? 'All Genres' : genre}
                </button>
              )) : (
                <p className="px-3 py-2 text-sm text-slate-500">No genres yet.</p>
              )}
            </div>
          </div>
          <div>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2">Settings</h2>
            <div className="mt-2 space-y-1">
              <div className="flex items-center justify-between px-3 py-2">
                <label htmlFor="fab-toggle" className="text-sm text-slate-600 select-none cursor-pointer">
                  Show 'Add' Button
                </label>
                <button
                  id="fab-toggle"
                  role="switch"
                  aria-checked={showFab}
                  onClick={() => setShowFab(!showFab)}
                  className={`${
                    showFab ? 'bg-sky-600' : 'bg-slate-300'
                  } relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-slate-50`}
                >
                  <span
                    aria-hidden="true"
                    className={`${
                      showFab ? 'translate-x-5' : 'translate-x-0'
                    } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
                  />
                </button>
              </div>
            </div>
          </div>
           <div>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2">Help &amp; Info</h2>
            <div className="mt-2 space-y-1">
               <button
                  onClick={onShowInfo}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md transition-colors text-slate-600 hover:bg-slate-200"
                >
                  <InfoIcon />
                  About Reed-Cat
                </button>
            </div>
          </div>
           <div>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2">Account</h2>
            <div className="mt-2 space-y-1">
               <button
                  onClick={onLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md transition-colors text-slate-600 hover:bg-slate-200"
                >
                  <LogoutIcon />
                  Logout
                </button>
            </div>
          </div>
        </nav>
      </div>
    </>
  );

  return (
    <>
      <aside className="fixed top-0 left-0 h-full w-64 bg-slate-50 border-r border-slate-200 z-40 flex-col flex-shrink-0 hidden lg:flex">
        {sidebarContent}
      </aside>
      
      <div
        className={`fixed inset-0 bg-black bg-opacity-50 z-30 transition-opacity lg:hidden ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      ></div>
      <aside className={`fixed top-0 left-0 h-full w-64 bg-slate-50 z-40 flex flex-col flex-shrink-0 transition-transform transform lg:hidden ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {sidebarContent}
      </aside>
    </>
  );
};

const escapeCsvCell = (cell: string | number | boolean | undefined | null): string => {
    if (cell === null || cell === undefined) {
        return '';
    }
    const cellStr = String(cell);
    if (cellStr.includes('"') || cellStr.includes(',') || cellStr.includes('\n')) {
        return `"${cellStr.replace(/"/g, '""')}"`;
    }
    return cellStr;
};

const exportBooksToCsv = (books: Book[], filename: string): void => {
    const headers = [
        'Title',
        'Author',
        'Genre',
        'Rating',
        'Copies',
        'Price',
        'Status',
        'Date Added',
        'Cover Image URL'
    ];

    const rows = books.map(book => {
        const title = book.isSeries && book.bookNumber ? `${book.title} (Book ${book.bookNumber})` : book.title;
        const rating = book.hasBeenRead && book.rating && book.rating > 0 ? book.rating : '';
        const price = `$${(book.price || 0).toFixed(2)}`;
        const status = book.hasBeenRead ? 'Read' : 'Unread';
        const dateAdded = new Date(book.dateAdded).toISOString().split('T')[0];

        return [
            title,
            book.author,
            book.genre || '',
            rating,
            book.copies || 1,
            price,
            status,
            dateAdded,
            book.coverImage || ''
        ].map(escapeCsvCell);
    });

    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    
    // Add UTF-8 BOM for better compatibility with Excel
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    if (link.href) {
        URL.revokeObjectURL(link.href);
    }
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

const processGeneratedImage = (imageDataUrl: string): Promise<string> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                return reject(new Error('Could not get canvas context'));
            }

            const maxWidth = 800;
            let { width, height } = img;
            
            if (width > maxWidth) {
                height = (maxWidth / width) * height;
                width = maxWidth;
            }

            canvas.width = width;
            canvas.height = height;
            ctx.drawImage(img, 0, 0, width, height);

            resolve(canvas.toDataURL('image/jpeg', 0.7));
        };
        img.onerror = (err) => reject(new Error('Generated image could not be loaded for processing.'));
        img.src = imageDataUrl;
    });
};

const generateCoverImage = async (title: string, author: string): Promise<string> => {
    if (!process.env.API_KEY) {
        console.error("API key is not configured.");
        throw new Error("Image generation service is not configured.");
    }

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const prompt = `A minimalist, abstract book cover for a book titled '${title}' by ${author}. The design should be simple, elegant, and modern, using a limited color palette. Avoid putting any text on the cover.`;
        
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: prompt,
            config: {
              numberOfImages: 1,
              aspectRatio: '1:1',
            },
        });

        if (response.generatedImages && response.generatedImages.length > 0) {
            const base64ImageBytes = response.generatedImages[0].image.imageBytes;
            const originalDataUrl = `data:image/png;base64,${base64ImageBytes}`;
            const processedDataUrl = await processGeneratedImage(originalDataUrl);
            return processedDataUrl;
        }
        throw new Error("No image was generated by the API.");
    } catch (error) {
        console.error("Error generating cover image:", error);
        throw error;
    }
};

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [view, setView] = useState<AppView>('catalog');

  const [books, setBooks] = useState<Book[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  
  const [sortBy, setSortBy] = useState<SortOption>('title');
  const [filterGenre, setFilterGenre] = useState<string>('all');
  const [filterReadStatus, setFilterReadStatus] = useState<ReadStatusFilter>('all');
  const [deletingBookId, setDeletingBookId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [showFab, setShowFab] = useState<boolean>(() => {
    try {
      const storedValue = localStorage.getItem('reed-cat-show-fab');
      return storedValue ? JSON.parse(storedValue) : true;
    } catch (error) {
      console.error("Failed to load FAB setting from local storage", error);
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('reed-cat-show-fab', JSON.stringify(showFab));
    } catch (error) {
      console.error("Failed to save FAB setting to local storage", error);
    }
  }, [showFab]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) {
      setBooks([]);
      return;
    }

    const booksColRef = collection(db, 'users', user.uid, 'books');
    const unsubscribe = onSnapshot(booksColRef, (snapshot) => {
      const userBooks = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      } as Book));
      setBooks(userBooks);
    }, (error) => {
      console.error("Error fetching books:", error);
    });

    return () => unsubscribe();
  }, [user]);

  const handleOpenAddModal = useCallback(() => {
    setEditingBook(null);
    setIsModalOpen(true);
  }, []);

  const handleOpenEditModal = useCallback((book: Book) => {
    setEditingBook(book);
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setEditingBook(null);
  }, []);

  const handleSaveBook = useCallback(async (bookData: Omit<Book, 'id' | 'dateAdded'>) => {
    if (!user) {
        throw new Error("You must be logged in to save books.");
    }

    try {
        const isNewBook = !editingBook;
        let imageUrl = bookData.coverImage;
        
        if (isNewBook && !imageUrl) {
            imageUrl = await generateCoverImage(bookData.title, bookData.author);
        }
        
        if (isNewBook) {
            const newBookPayload = {
                ...bookData,
                coverImage: imageUrl || '',
                dateAdded: new Date().toISOString(),
            };
            await addDoc(collection(db, 'users', user.uid, 'books'), newBookPayload);
        } else {
            const updatedBookPayload = {
                ...bookData,
                coverImage: imageUrl || '',
            };
            const bookRef = doc(db, 'users', user.uid, 'books', editingBook!.id);
            await updateDoc(bookRef, updatedBookPayload);
        }
    } catch (error) {
        const err = error as Error;
        console.error("Error saving book:", err);
        throw err; // Re-throw so the modal can handle its UI state
    }
  }, [editingBook, user]);
  
  const handleRequestDelete = useCallback((id: string) => {
    setDeletingBookId(id);
  }, []);

  const handleCloseConfirmModal = useCallback(() => {
    setDeletingBookId(null);
  }, []);
  
  const handleConfirmDelete = useCallback(() => {
    if (deletingBookId && user) {
        const bookRef = doc(db, 'users', user.uid, 'books', deletingBookId);
        deleteDoc(bookRef);
        setDeletingBookId(null);
    }
  }, [deletingBookId, user]);

  const deletingBook = useMemo(() => {
    if (!deletingBookId) return null;
    return books.find(b => b.id === deletingBookId) || null;
  }, [books, deletingBookId]);

  const genres = useMemo(() => {
    const allGenres = new Set(books.map(b => b.genre).filter((g): g is string => !!g));
    return ['all', ...Array.from(allGenres).sort((a, b) => a.localeCompare(b))];
  }, [books]);

  const sortedAndFilteredBooks = useMemo(() => {
    const filteredBooks = books.filter(book => {
        const genreMatch = filterGenre === 'all' ? true : book.genre === filterGenre;
        const readStatusMatch = 
            filterReadStatus === 'all' ? true :
            filterReadStatus === 'read' ? book.hasBeenRead :
            !book.hasBeenRead;
        return genreMatch && readStatusMatch;
    });

    const booksCopy = [...filteredBooks];
    switch (sortBy) {
      case 'title':
        return booksCopy.sort((a, b) => a.title.localeCompare(b.title));
      case 'author':
        return booksCopy.sort((a, b) => {
          const authorCompare = a.author.localeCompare(b.author);
          if (authorCompare !== 0) return authorCompare;
          const aIsSeries = a.isSeries && a.bookNumber != null && a.bookNumber !== '';
          const bIsSeries = b.isSeries && b.bookNumber != null && b.bookNumber !== '';
          if (aIsSeries && !bIsSeries) return -1;
          if (!aIsSeries && bIsSeries) return 1;
          if (aIsSeries && bIsSeries) {
            const aNum = Number(a.bookNumber);
            const bNum = Number(b.bookNumber);
            if (aNum !== bNum) return aNum - bNum;
          }
          return a.title.localeCompare(b.title);
        });
      case 'rating':
        return booksCopy.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      case 'copies':
        return booksCopy.sort((a, b) => (b.copies || 0) - (a.copies || 0));
      case 'price':
        return booksCopy.sort((a, b) => (b.price || 0) - (a.price || 0));
      case 'dateAdded-newest':
        return booksCopy.sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime());
      case 'dateAdded-oldest':
        return booksCopy.sort((a, b) => new Date(a.dateAdded).getTime() - new Date(b.dateAdded).getTime());
      default:
        return booksCopy;
    }
  }, [books, sortBy, filterGenre, filterReadStatus]);
  
  const handleExport = useCallback(() => {
    const date = new Date().toISOString().split('T')[0];
    const filename = `reed-cat_catalog_${date}.csv`;
    exportBooksToCsv(sortedAndFilteredBooks, filename);
  }, [sortedAndFilteredBooks]);
  
  const handleCloseSidebar = useCallback(() => setIsSidebarOpen(false), []);

  const handleLogout = useCallback(async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out:", error);
    }
  }, []);
  
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <LoadingSpinner className="h-12 w-12 text-sky-700" />
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 font-sans flex flex-col">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={handleCloseSidebar}
        onAddBook={handleOpenAddModal}
        onExport={handleExport}
        genres={genres}
        filterGenre={filterGenre}
        setFilterGenre={(genre) => { setFilterGenre(genre); setView('catalog'); handleCloseSidebar(); }}
        sortBy={sortBy}
        setSortBy={(sort) => { setSortBy(sort); setView('catalog'); handleCloseSidebar(); }}
        filterReadStatus={filterReadStatus}
        setFilterReadStatus={(status) => { setFilterReadStatus(status); setView('catalog'); handleCloseSidebar(); }}
        showFab={showFab}
        setShowFab={setShowFab}
        onLogout={handleLogout}
        onShowInfo={() => { setView('info'); handleCloseSidebar(); }}
      />

      <div className="lg:pl-64 flex flex-col flex-grow">
         <header className="sticky top-0 z-20 bg-slate-100/80 backdrop-blur-sm lg:hidden">
            <div className="mx-auto px-4 py-3 flex items-center justify-between border-b border-slate-200">
                <button onClick={() => setIsSidebarOpen(true)} className="p-1 text-slate-500 hover:text-slate-800" aria-label="Open menu">
                    <MenuIcon />
                </button>
                <h1 className="text-xl font-serif font-bold tracking-tight text-slate-800">
                    Reed-Cat
                </h1>
                <div className="w-7"></div>
            </div>
        </header>

        {view === 'catalog' ? (
          <main className="mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-grow">
              <div className="mb-8">
                  <h2 className="text-3xl font-serif font-bold text-slate-900 capitalize">
                      {filterGenre === 'all' ? 'All Books' : filterGenre}
                  </h2>
                  <p className="text-slate-500 mt-1">
                      {sortedAndFilteredBooks.length} book{sortedAndFilteredBooks.length !== 1 ? 's' : ''} in your collection.
                  </p>
              </div>
            
              {books.length > 0 ? (
                  sortedAndFilteredBooks.length > 0 ? (
                      <BookTable 
                          books={sortedAndFilteredBooks} 
                          onEdit={handleOpenEditModal} 
                          onDelete={handleRequestDelete} 
                      />
                  ) : (
                      <div className="text-center py-16 px-6 bg-white rounded-lg border border-slate-200">
                          <h2 className="text-2xl font-semibold text-slate-800">No Matching Books</h2>
                          <p className="mt-2 text-slate-500">
                              No books in your collection match the current filters.
                          </p>
                          <button 
                              onClick={() => { setFilterGenre('all'); setFilterReadStatus('all'); }}
                              className="mt-4 px-4 py-2 bg-sky-700 text-white rounded-md hover:bg-sky-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white focus:ring-sky-600"
                          >
                              Clear Filters
                          </button>
                      </div>
                  )
              ) : (
                  <div className="text-center py-16 px-6 bg-white rounded-lg border border-slate-200">
                      <EmptyIcon className="mx-auto h-16 w-16 text-slate-400" />
                      <h2 className="mt-4 text-2xl font-semibold text-slate-800">Your Catalog is Empty</h2>
                      <p className="mt-2 text-slate-500">
                          Click "Add New Book" to start building your collection.
                      </p>
                  </div>
              )}
          </main>
        ) : (
          <InfoPage onBack={() => setView('catalog')} />
        )}
        
        <footer className="text-center py-6 px-4 text-sm text-slate-500 relative">
            <p>&copy; {new Date().getFullYear()} Reed-Cat. All rights reserved.</p>
        </footer>
      </div>

      {showFab && (
        <button
          onClick={handleOpenAddModal}
          className="fixed bottom-6 right-6 lg:bottom-8 lg:right-8 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-sky-700 text-white shadow-lg transition-all duration-300 ease-in-out hover:bg-sky-800 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-100 focus:ring-sky-600"
          aria-label="Add new book"
        >
          <PlusIcon className="h-7 w-7" />
        </button>
      )}

      <BookFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSave={handleSaveBook}
        book={editingBook}
      />

      <ConfirmDeleteModal
        isOpen={!!deletingBookId}
        onClose={handleCloseConfirmModal}
        onConfirm={handleConfirmDelete}
        bookTitle={deletingBook?.title}
      />
    </div>
  );
};

export default App;