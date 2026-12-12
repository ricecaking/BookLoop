
const defaultBooks = [
    { id: 1, title: "The Cruel Prince", author: "Holly Black", genre: "Fantasy", condition: "Good", owner: "Mika", image: "https://covers.openlibrary.org/b/isbn/9780316310277-L.jpg" },
    { id: 2, title: "Six of Crows", author: "Leigh Bardugo", genre: "Fantasy", condition: "Very Good", owner: "Andre", image: "https://covers.openlibrary.org/b/isbn/9781627792127-L.jpg" },
    { id: 3, title: "The Love Hypothesis", author: "Ali Hazelwood", genre: "Romance", condition: "Good", owner: "Sofia", image: "https://covers.openlibrary.org/b/isbn/9780593336823-L.jpg" },
    { id: 4, title: "A Good Girl's Guide to Murder", author: "Holly Jackson", genre: "Mystery", condition: "Very Good", owner: "Nathan", image: "https://covers.openlibrary.org/b/isbn/9781984896391-L.jpg" },
    { id: 5, title: "The Silent Patient", author: "Alex Michaelides", genre: "Fiction", condition: "Good", owner: "Jamie", image: "https://covers.openlibrary.org/b/isbn/9781250301697-L.jpg" },
    { id: 6, title: "Dune", author: "Frank Herbert", genre: "Sci-Fi", condition: "Very Good", owner: "Lance", image: "https://covers.openlibrary.org/b/isbn/9780441013593-L.jpg" },
    { id: 7, title: "Fourth Wing", author: "Rebecca Yarros", genre: "Fantasy", condition: "Like New", owner: "Ella", image: "https://covers.openlibrary.org/b/isbn/9781649374042-L.jpg" },
    { id: 8, title: "It Ends with Us", author: "Colleen Hoover", genre: "Romance", condition: "Good", owner: "Chris", image: "https://covers.openlibrary.org/b/isbn/9781501110368-L.jpg" }
];

// STORAGE

function loadStorage(key, fallback) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : fallback;
    } catch {
        return fallback;
    }
}


let currentProfile = localStorage.getItem("bookloop_activeProfile");

if (!["zed", "krystein"].includes(currentProfile)) {
    currentProfile = "zed";
}

function loadProfileStorage(section, legacyKey, fallback) {
    const key = `bookloop_profile_${currentProfile}_${section}`;
    const saved = localStorage.getItem(key);

    if (saved !== null) {
        return loadStorage(key, fallback);
    }

    // Preserve and migrate Zed's existing data.
    if (currentProfile === "zed" && legacyKey) {
        const legacyData = localStorage.getItem(legacyKey);

        if (legacyData !== null) {
            const data = loadStorage(legacyKey, fallback);
            localStorage.setItem(key, JSON.stringify(data));
            return data;
        }
    }

    return fallback;
}

function getProfileStorage(profile, section, fallback) {
    const key = `bookloop_profile_${profile}_${section}`;
    return loadStorage(key, fallback);
}

function setProfileStorage(profile, section, data) {
    const key = `bookloop_profile_${profile}_${section}`;
    localStorage.setItem(key, JSON.stringify(data));
}

// Marketplace listings remain shared.
let books = loadStorage("bookloop_books", defaultBooks);

// Personal data is separated by profile.
let myBooks = loadProfileStorage("myBooks", "bookloop_myBooks", []);
let wishlist = loadProfileStorage("wishlist", "bookloop_wishlist", []);

function getProfileIdFromName(name) {
    const normalized = String(name || "").toLowerCase();

    if (normalized === "zed") return "zed";
    if (normalized === "krystein") return "krystein";

    return null;
}

function loadSharedOffers() {
    const sharedKey = "bookloop_shared_offers";
    const savedShared = localStorage.getItem(sharedKey);

    if (savedShared !== null) {
        return loadStorage(sharedKey, []);
    }

    // Preserve offers that were previously stored separately.
    const zedOffers = loadStorage(
        "bookloop_profile_zed_offers",
        loadStorage("bookloop_offers", [])
    );

    const krysteinOffers = loadStorage(
        "bookloop_profile_krystein_offers",
        []
    );

    const migratedOffers = [];

    [
        { profile: "zed", data: zedOffers },
        { profile: "krystein", data: krysteinOffers }
    ].forEach(({ profile, data }) => {
        data.forEach(offer => {
            const senderProfile = offer.senderProfile ||
                (offer.direction === "Outgoing"
                    ? profile
                    : getProfileIdFromName(offer.owner));

            const recipientProfile = offer.recipientProfile ||
                (offer.direction === "Incoming"
                    ? profile
                    : getProfileIdFromName(offer.owner));

            migratedOffers.push({
                ...offer,
                senderProfile,
                recipientProfile,
                senderName: offer.senderName ||
                    (offer.direction === "Outgoing"
                        ? (profile === "zed" ? "Zed" : "Krystein")
                        : offer.owner)
            });
        });
    });

    localStorage.setItem(sharedKey, JSON.stringify(migratedOffers));

    return migratedOffers;
}

let offers = loadSharedOffers();

let tradeHistory = loadProfileStorage("tradeHistory", "bookloop_tradeHistory", []);

function loadSharedConversations() {
    const key = "bookloop_shared_conversations";
    const saved = localStorage.getItem(key);

    if (saved !== null) {
        return loadStorage(key, []);
    }

    const zedConversations = loadProfileStorage(
        "conversations",
        "bookloop_conversations",
        []
    );

    const krysteinConversations = loadStorage(
        "bookloop_profile_krystein_conversations",
        []
    );

    const migrated = [
        ...zedConversations.map(conversation => ({
            ...conversation,
            participants: conversation.participants || ["zed"],
            ownerProfile: "zed"
        })),
        ...krysteinConversations.map(conversation => ({
            ...conversation,
            participants: conversation.participants || ["krystein"],
            ownerProfile: "krystein"
        }))
    ];

    localStorage.setItem(key, JSON.stringify(migrated));

    return migrated;
}

let conversations = loadSharedConversations();

let activeConversationId = null;

function saveData() {
    localStorage.setItem("bookloop_books", JSON.stringify(books));

    localStorage.setItem(
        `bookloop_profile_${currentProfile}_myBooks`,
        JSON.stringify(myBooks)
    );

    localStorage.setItem(
        `bookloop_profile_${currentProfile}_wishlist`,
        JSON.stringify(wishlist)
    );

    localStorage.setItem(
    "bookloop_shared_offers",
    JSON.stringify(offers)
);

    localStorage.setItem(
        `bookloop_profile_${currentProfile}_tradeHistory`,
        JSON.stringify(tradeHistory)
    );
}


// ELEMENTS

const bookGrid = document.getElementById("bookGrid");
const myBookGrid = document.getElementById("myBookGrid");
const wishlistGrid = document.getElementById("wishlistGrid");

const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");

const locationInput = document.getElementById("locationFilter");
const locationFilterBtn = document.getElementById("locationFilterBtn");
const clearLocationBtn = document.getElementById("clearLocationBtn");

const profileSwitcher = document.getElementById("profileSwitcher");
const profileAvatar = document.getElementById("profileAvatar");

const bookCount = document.getElementById("bookCount");
const emptyState = document.getElementById("emptyState");
const myBooksEmpty = document.getElementById("myBooksEmpty");
const wishlistEmpty = document.getElementById("wishlistEmpty");

const filters = document.querySelectorAll(".filter");
const navLinks = document.querySelectorAll(".nav-link");
const offerTabs = document.querySelectorAll(".offer-tab");

let selectedGenre = "All";
let selectedTargetBookId = null;
let activeOfferTab = "outgoing";

// HELPERS
function getProfileName() {
    return currentProfile === "krystein" ? "Krystein" : "Zed";
}
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[character]));
}

function safeImage(url) {
    const fallback =
        "https://placehold.co/400x600/f0eee8/555555?text=Book+Cover";

    if (!url) return fallback;

    // Allow uploaded images, which are stored as base64 data URLs.
    if (/^data:image\/(jpeg|jpg|png|gif|webp);base64,[A-Za-z0-9+\/=]+$/i.test(url)) {
        return url;
    }

    try {
        const parsed = new URL(url);

        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
            return parsed.href;
        }
    } catch {}

    return fallback;
}

function imageHTML(url, title) {
    return `
        <img src="${escapeHTML(safeImage(url))}"
        alt="${escapeHTML(title)} cover"
        onerror="this.onerror=null;this.src='https://placehold.co/400x600/f0eee8/555555?text=Book+Cover';">
    `;
}

function getBook(id) {
    return books.find(book => String(book.id) === String(id))
        || myBooks.find(book => String(book.id) === String(id));
}
function getOfferBookHTML(bookOrId) {
    const book = typeof bookOrId === "object" && bookOrId !== null
        ? bookOrId
        : getBook(bookOrId);

    if (!book) {
        return `<div class="offer-book">Book no longer available</div>`;
    }

    return `
        <div class="exchange-book">
            ${imageHTML(book.image, book.title)}
            <div>
                <h5>${escapeHTML(book.title)}</h5>
                <p>${escapeHTML(book.author || "Unknown author")}</p>
            </div>
        </div>
    `;
}
// NAVIGATION

function navigateTo(pageId) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.getElementById(pageId).classList.add("active");

    navLinks.forEach(link => {
        link.classList.toggle("active", link.dataset.page === pageId);
    });

    if (pageId === "bookshelf") renderMyBooks();
    if (pageId === "wishlist") renderWishlist();
    if (pageId === "offers") renderOffers();
    if (pageId === "history") renderTradeHistory();
    if (pageId === "messages") renderMessages();

    window.scrollTo(0, 0);
}

navLinks.forEach(link => {
    link.addEventListener("click", function(event) {
        event.preventDefault();
        navigateTo(this.dataset.page);
    });
});

// MARKETPLACE

function renderBooks() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    const locationTerm = locationInput.value.toLowerCase().trim();

    const filteredBooks = books.filter(book => {
        const matchesSearch =
            book.title.toLowerCase().includes(searchTerm) ||
            book.author.toLowerCase().includes(searchTerm) ||
            book.genre.toLowerCase().includes(searchTerm);

        const matchesGenre =
    selectedGenre === "All" || book.genre === selectedGenre;

const matchesLocation =
    (book.location || "").toLowerCase().includes(locationTerm);

return matchesSearch && matchesGenre && matchesLocation;
    });

    bookGrid.innerHTML = "";

    filteredBooks.forEach(book => {
        const card = document.createElement("div");
        card.className = "book-card";

        const isSaved = wishlist.some(item => item.id === book.id);

        card.innerHTML = `
            <div class="book-image">
                ${imageHTML(book.image, book.title)}
                <span class="condition-badge">
                    ${escapeHTML(book.condition)}
                </span>
            </div>

            <div class="book-info">
                <span class="book-genre">${escapeHTML(book.genre)}</span>
                <h3>${escapeHTML(book.title)}</h3>
                <p class="book-author">by ${escapeHTML(book.author)}</p>

                <div class="book-owner">
                    Listed by ${escapeHTML(book.owner)}
                </div>

${book.location ? `
    <div class="book-location">
        Location: ${escapeHTML(book.location)}
    </div>
` : ""}

                <button class="book-trade"
                onclick="makeOffer(${book.id})">
                    Make an Offer
                </button>

                <button class="wishlist-button ${isSaved ? "saved" : ""}"
                onclick="toggleWishlist(${book.id})">
                    ${isSaved ? "Remove from Wishlist" : "Add to Wishlist"}
                </button>
            </div>
        `;

        bookGrid.appendChild(card);
    });

    bookCount.textContent = `${filteredBooks.length} books`;
    emptyState.hidden = filteredBooks.length !== 0;
}

searchBtn.addEventListener("click", renderBooks);
searchInput.addEventListener("input", renderBooks);

locationFilterBtn.addEventListener("click", renderBooks);

locationInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        renderBooks();
    }
});

clearLocationBtn.addEventListener("click", function() {
    locationInput.value = "";
    renderBooks();
});

searchInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter") renderBooks();
});

filters.forEach(filter => {
    filter.addEventListener("click", function() {
        filters.forEach(button => button.classList.remove("active"));
        this.classList.add("active");

        selectedGenre = this.dataset.genre;
        renderBooks();
    });
});

// ADD BOOK FORM

// ADD BOOK FORM

function toggleAddBookForm() {
    const form = document.getElementById("addBookForm");

    form.hidden = !form.hidden;

    if (!form.hidden) {
        form.scrollIntoView({ behavior: "smooth", block: "start" });
    }
}

// Compress an uploaded image before storing it in localStorage.
function compressBookImage(file) {
    return new Promise((resolve, reject) => {
        if (!file || !file.type.startsWith("image/")) {
            reject(new Error("Please select a valid image file."));
            return;
        }

        const reader = new FileReader();

        reader.onerror = () => reject(
            new Error("The selected image could not be read.")
        );

        reader.onload = () => {
            const image = new Image();

            image.onerror = () => reject(
                new Error("The selected image could not be loaded.")
            );

            image.onload = () => {
                const maxDimension = 900;

                const scale = Math.min(
                    1,
                    maxDimension / Math.max(image.width, image.height)
                );

                const canvas = document.createElement("canvas");

                canvas.width = Math.max(1, Math.round(image.width * scale));
                canvas.height = Math.max(1, Math.round(image.height * scale));

                const context = canvas.getContext("2d");

                context.fillStyle = "#ffffff";
                context.fillRect(0, 0, canvas.width, canvas.height);

                context.drawImage(
                    image,
                    0,
                    0,
                    canvas.width,
                    canvas.height
                );

                let quality = 0.78;

                let compressedImage = canvas.toDataURL(
                    "image/jpeg",
                    quality
                );

                while (compressedImage.length > 400000 && quality > 0.4) {
                    quality -= 0.08;

                    compressedImage = canvas.toDataURL(
                        "image/jpeg",
                        quality
                    );
                }

                resolve(compressedImage);
            };

            image.src = reader.result;
        };

        reader.readAsDataURL(file);
    });
}

// Show a preview when an image file is selected.
const bookImageFileInput = document.getElementById("bookImageFile");

const bookImagePreviewContainer = document.getElementById(
    "bookImagePreviewContainer"
);

const bookImagePreview = document.getElementById("bookImagePreview");

let bookImagePreviewURL = null;

bookImageFileInput.addEventListener("change", function() {
    const file = this.files[0];

    if (bookImagePreviewURL) {
        URL.revokeObjectURL(bookImagePreviewURL);
        bookImagePreviewURL = null;
    }

    if (!file) {
        bookImagePreviewContainer.hidden = true;
        bookImagePreview.removeAttribute("src");
        return;
    }

    if (!file.type.startsWith("image/")) {
        alert("Please choose an image file.");

        this.value = "";

        bookImagePreviewContainer.hidden = true;
        return;
    }

    bookImagePreviewURL = URL.createObjectURL(file);

    bookImagePreview.src = bookImagePreviewURL;

    bookImagePreviewContainer.hidden = false;
});

// Submit the Add Book form.
document.getElementById("bookForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const submitButton = this.querySelector('button[type="submit"]');

    submitButton.disabled = true;

    try {
        const selectedImage = bookImageFileInput.files[0];

        const imageValue = selectedImage
            ? await compressBookImage(selectedImage)
            : document.getElementById("bookImage").value.trim();

        const newBook = {
            id: Date.now(),
            title: document.getElementById("bookTitle").value.trim(),
            author: document.getElementById("bookAuthor").value.trim(),
            genre: document.getElementById("bookGenre").value,
            condition: document.getElementById("bookCondition").value,
            owner: getProfileName(),
            image: imageValue,
            location: document.getElementById("bookLocation").value.trim()
        };

        myBooks.push(newBook);
        books.unshift(newBook);

        try {
            saveData();
        } catch (storageError) {
            myBooks = myBooks.filter(book => book.id !== newBook.id);

            books = books.filter(book => book.id !== newBook.id);

            throw new Error(
                "Your browser may be running low on website storage. Try a smaller image or remove some old listings."
            );
        }

        this.reset();

        if (bookImagePreviewURL) {
            URL.revokeObjectURL(bookImagePreviewURL);
            bookImagePreviewURL = null;
        }

        bookImagePreviewContainer.hidden = true;

        bookImagePreview.removeAttribute("src");

        document.getElementById("addBookForm").hidden = true;

        renderMyBooks();
        renderBooks();

        alert("Your book has been listed!");

    } catch (error) {
        alert(error.message || "The book could not be listed. Please try again.");

    } finally {
        submitButton.disabled = false;
    }
});

// MY BOOKSHELF

function renderMyBooks() {
    myBookGrid.innerHTML = "";

    myBooks.forEach(book => {
        const card = document.createElement("div");
        card.className = "book-card";

        card.innerHTML = `
            <div class="book-image">
                ${imageHTML(book.image, book.title)}
                <span class="condition-badge">
                    ${escapeHTML(book.condition)}
                </span>
            </div>

            <div class="book-info">
                <span class="book-genre">${escapeHTML(book.genre)}</span>
                <h3>${escapeHTML(book.title)}</h3>
                <p class="book-author">by ${escapeHTML(book.author)}</p>

                <div class="book-owner">Listed by you</div>
                ${book.location ? `
    <div class="book-location">
        Location: ${escapeHTML(book.location)}
    </div>
` : ""}
                <button class="remove-book"
                onclick="removeMyBook(${book.id})">
                    Remove Listing
                </button>
            </div>
        `;

        myBookGrid.appendChild(card);
    });

    myBooksEmpty.hidden = myBooks.length !== 0;
}

function removeMyBook(bookId) {
    const book = myBooks.find(book => book.id === bookId);

    if (!book) return;

    const involvedInPendingTrade = offers.some(offer =>
        offer.status === "Pending" &&
        (offer.targetBookId === bookId ||
         offer.offeredBookIds.includes(bookId))
    );

    if (involvedInPendingTrade) {
        alert("This book is involved in a pending offer. Cancel or resolve the offer first.");
        return;
    }

    if (!confirm(`Remove "${book.title}" from your listings?`)) return;

    myBooks = myBooks.filter(book => book.id !== bookId);
    books = books.filter(item => item.id !== bookId);
    wishlist = wishlist.filter(item => item.id !== bookId);

    saveData();

    renderMyBooks();
    renderBooks();
    renderWishlist();
}

// WISHLIST

function toggleWishlist(bookId) {
    const book = getBook(bookId);

    if (!book) return;

    const isSaved = wishlist.some(item => item.id === bookId);

    if (isSaved) {
        wishlist = wishlist.filter(item => item.id !== bookId);
    } else {
        wishlist.push(book);
    }

    saveData();

    renderBooks();
    renderWishlist();
}

function renderWishlist() {
    wishlistGrid.innerHTML = "";

    wishlist.forEach(book => {
        const card = document.createElement("div");
        card.className = "book-card";

        card.innerHTML = `
            <div class="book-image">
                ${imageHTML(book.image, book.title)}
                <span class="condition-badge">
                    ${escapeHTML(book.condition)}
                </span>
            </div>

            <div class="book-info">
                <span class="book-genre">${escapeHTML(book.genre)}</span>
                <h3>${escapeHTML(book.title)}</h3>
                <p class="book-author">by ${escapeHTML(book.author)}</p>

                <div class="book-owner">
                    Listed by ${escapeHTML(book.owner)}
                </div>

                <button class="book-trade"
                onclick="makeOffer(${book.id})">
                    Make an Offer
                </button>

                <button class="wishlist-button"
                onclick="toggleWishlist(${book.id})">
                    Remove from Wishlist
                </button>
            </div>
        `;

        wishlistGrid.appendChild(card);
    });

    wishlistEmpty.hidden = wishlist.length !== 0;
}

// TRADE OFFER MODAL

function makeOffer(bookId) {
    const targetBook = getBook(bookId);

    if (!targetBook) return;

    if (targetBook.owner === getProfileName()) {
        alert("You cannot make an offer on your own book.");
        return;
    }

    selectedTargetBookId = bookId;

    document.getElementById("offerTargetTitle").textContent =
        targetBook.title;

    document.getElementById("targetBookSummary").innerHTML = `
        ${imageHTML(targetBook.image, targetBook.title)}
        <div>
            <h4>${escapeHTML(targetBook.title)}</h4>
            <p>by ${escapeHTML(targetBook.author)}</p>
            <p>Condition: ${escapeHTML(targetBook.condition)}</p>
            <p>Owner: ${escapeHTML(targetBook.owner)}</p>
        </div>
    `;

    renderOfferChoices();

    document.getElementById("offerCash").value = 0;
    document.getElementById("offerMessage").value = "";

    updateOfferSummary();

    document.getElementById("offerModal").hidden = false;
    document.body.style.overflow = "hidden";
}

function renderOfferChoices() {
    const choices = document.getElementById("offerBookChoices");

    choices.innerHTML = "";

    if (myBooks.length === 0) {
        choices.innerHTML = `
            <div class="empty-state">
                <h3>You have no books listed</h3>
                <p>Add books to your bookshelf before making an offer.</p>
            </div>
        `;

        return;
    }

    myBooks.forEach(book => {
        const pendingUse = offers.some(offer =>
            offer.status === "Pending" &&
            offer.offeredBookIds.includes(book.id)
        );

        const choice = document.createElement("label");
        choice.className = "offer-book-choice";

        choice.innerHTML = `
            <input type="checkbox" name="offerBooks"
            value="${book.id}" ${pendingUse ? "disabled" : ""}>

            ${imageHTML(book.image, book.title)}

            <div>
                <h4>${escapeHTML(book.title)}</h4>
                <p>${escapeHTML(book.author)}</p>
                <p>${escapeHTML(book.condition)}</p>
                ${pendingUse ? "<p>Already in a pending offer</p>" : ""}
            </div>
        `;

        choices.appendChild(choice);
    });

    choices.querySelectorAll("input").forEach(input => {
        input.addEventListener("change", updateOfferSummary);
    });
}

function updateOfferSummary() {
    const selected = [...document.querySelectorAll(
        'input[name="offerBooks"]:checked'
    )];

    const cash = Math.max(
        0,
        Number(document.getElementById("offerCash").value) || 0
    );

    const summary = document.getElementById("offerSummary");

    const selectedTitles = selected.map(input => {
        const book = myBooks.find(book => book.id === Number(input.value));
        return book ? book.title : "";
    });

    summary.innerHTML = `
        <strong>Your offer:</strong><br>
        ${selectedTitles.length
            ? selectedTitles.map(escapeHTML).join(", ")
            : "No books selected"}
        ${cash > 0 ? `<br>Plus ₱${cash.toLocaleString("en-PH")}` : ""}
    `;
}

document.getElementById("offerCash").addEventListener(
    "input", updateOfferSummary
);

function closeOfferModal() {
    document.getElementById("offerModal").hidden = true;
    document.body.style.overflow = "";
    selectedTargetBookId = null;
}

function submitOffer() {
    if (selectedTargetBookId === null) return;

    const targetBook = getBook(selectedTargetBookId);

    if (!targetBook) {
        alert("This book is no longer available.");
        closeOfferModal();
        renderBooks();
        return;
    }

    const selectedBooks = [...document.querySelectorAll(
        'input[name="offerBooks"]:checked'
    )].map(input => Number(input.value));

    const cash = Math.max(
        0,
        Number(document.getElementById("offerCash").value) || 0
    );

    const message = document.getElementById("offerMessage").value.trim();

    if (selectedBooks.length === 0 && cash === 0) {
        alert("Select at least one book or add a cash offer.");
        return;
    }

    if (selectedBooks.length === 0 && cash > 0) {
        alert("This prototype requires at least one book in your offer. Cash can be added on top.");
        return;
    }

    const unavailable = selectedBooks.some(id =>
        !myBooks.some(book => book.id === id) ||
        offers.some(offer =>
            offer.status === "Pending" &&
            offer.offeredBookIds.includes(id)
        )
    );

    if (unavailable) {
        alert("One or more books in your offer are no longer available.");
        renderOfferChoices();
        return;
    }

    const newOffer = {
    id: Date.now(),
    targetBookId: selectedTargetBookId,
    offeredBookIds: selectedBooks,
    cash: cash,
    message: message,
    owner: targetBook.owner,
    senderProfile: currentProfile,
    recipientProfile: getProfileIdFromName(targetBook.owner),
    senderName: getProfileName(),
    status: "Pending",
    direction: "Outgoing",
    date: new Date().toLocaleDateString()
};

    offers.unshift(newOffer);

    saveData();

    closeOfferModal();
    renderOffers();

    alert("Your trade offer has been sent!");
}

// OFFERS

function switchOfferTab(tab) {
    activeOfferTab = tab;

    offerTabs.forEach(button => {
        button.classList.toggle("active", button.dataset.offerTab === tab);
    });

    document.getElementById("outgoingOffers").hidden = tab !== "outgoing";
    document.getElementById("incomingOffers").hidden = tab !== "incoming";

    renderOffers();
}

offerTabs.forEach(tab => {
    tab.addEventListener("click", function() {
        switchOfferTab(this.dataset.offerTab);
    });
});

function renderOffers() {
    renderOutgoingOffers();
    renderIncomingOffers();
    
    const outgoing = offers.filter(
    offer => offer.senderProfile === currentProfile
);

const incoming = offers.filter(
    offer => offer.recipientProfile === currentProfile
);

    document.getElementById("outgoingOffers").hidden =
        activeOfferTab !== "outgoing";

    document.getElementById("incomingOffers").hidden =
        activeOfferTab !== "incoming";

    document.getElementById("outgoingEmpty").hidden =
        activeOfferTab !== "outgoing" || outgoing.length !== 0;

    document.getElementById("incomingEmpty").hidden =
        activeOfferTab !== "incoming" || incoming.length !== 0;
}

function renderOutgoingOffers() {
    const container = document.getElementById("outgoingOffers");
    container.innerHTML = "";

    const outgoing = offers.filter(
    offer => offer.senderProfile === currentProfile
);

    outgoing.forEach(offer => {
        const targetBook = getBook(offer.targetBookId);

        const offeredBooks = offer.offeredBookIds.map(getBook).filter(Boolean);

        const card = document.createElement("div");
        card.className = "offer-card";

        card.innerHTML = `
            <div class="offer-card-header">
                <h3>Offer to ${escapeHTML(offer.owner)}</h3>
                <span class="offer-status ${offer.status.toLowerCase()}">
                    ${escapeHTML(offer.status)}
                </span>
            </div>

            <div class="offer-exchange">

                <div class="exchange-column">
                    <h4>YOU OFFER</h4>
                    ${offeredBooks.map(getOfferBookHTML).join("")}
                    ${offer.cash > 0
                        ? `<div class="offer-cash">+ ₱${offer.cash.toLocaleString("en-PH")}</div>`
                        : ""}
                </div>

                <div class="exchange-column">
                    <h4>YOU WANT</h4>
                    ${getOfferBookHTML(targetBook)}
                </div>

            </div>

            ${offer.message
                ? `<div class="offer-message">${escapeHTML(offer.message)}</div>`
                : ""}

            <p class="offer-meta">Submitted: ${escapeHTML(offer.date)}</p>

<div class="offer-actions">

    <button class="primary-button"
        onclick="messageOfferPartner(${offer.id})">
        Message
    </button>

    ${offer.status === "Pending"
        ? `
            <button class="accept-offer"
                onclick="acceptOffer(${offer.id})">
                Accept
            </button>

            <button class="reject-offer"
                onclick="rejectOffer(${offer.id})">
                Reject
            </button>
        `
        : ""}

</div>

</div>
        `;

        container.appendChild(card);
    });

    document.getElementById("outgoingEmpty").hidden = outgoing.length !== 0;
}

function renderIncomingOffers() {
    const container = document.getElementById("incomingOffers");
    container.innerHTML = "";

    // DEMONSTRATION INCOMING OFFER
    // Generates a simulated offer for your first book
    // so you can test the incoming offer workflow.

    let demoOffer = offers.find(
    offer => offer.demo === true &&
    offer.recipientProfile === currentProfile
);

    if (!demoOffer && myBooks.length > 0) {
        const demoBook = books.find(book => book.owner !== getProfileName());

        if (demoBook) {
            demoOffer = {
                id: Date.now() + 900,
                targetBookId: myBooks[0].id,
                offeredBookIds: [demoBook.id],
                cash: 100,
                message: "Would you consider this book plus ₱100 for your listing?",
                owner: demoBook.owner,
                senderProfile: null,
                recipientProfile: currentProfile,
                status: "Pending",
                direction: "Incoming",
                date: new Date().toLocaleDateString(),
                demo: true
            };

            offers.push(demoOffer);
            saveData();
        }
    }

    const incoming = offers.filter(
    offer => offer.recipientProfile === currentProfile
);
    incoming.forEach(offer => {
        const targetBook = myBooks.find(book => book.id === offer.targetBookId);
        const offeredBooks = offer.offeredBookIds.map(getBook).filter(Boolean);

        const card = document.createElement("div");
        card.className = "offer-card";

        card.innerHTML = `
            <div class="offer-card-header">
                <h3>Offer from ${offer.senderName || offer.owner}</h3>
                <span class="offer-status ${offer.status.toLowerCase()}">
                    ${escapeHTML(offer.status)}
                </span>
            </div>

            <div class="offer-exchange">

                <div class="exchange-column">
                    <h4>THEY OFFER</h4>
                    ${offeredBooks.map(getOfferBookHTML).join("")}
                    ${offer.cash > 0
                        ? `<div class="offer-cash">+ ₱${offer.cash.toLocaleString("en-PH")}</div>`
                        : ""}
                </div>

                <div class="exchange-column">
                    <h4>YOUR BOOK</h4>
                    ${getOfferBookHTML(targetBook)}
                </div>

            </div>

            ${offer.message
                ? `<div class="offer-message">${escapeHTML(offer.message)}</div>`
                : ""}

            <p class="offer-meta">
                Submitted: ${escapeHTML(offer.date)}
                ${offer.demo ? " · Demonstration offer" : ""}
            </p>

<div class="offer-actions">

    <button class="primary-button"
        onclick="messageOfferPartner(${offer.id})">
        Message
    </button>

    ${offer.status === "Pending"
        ? `
            <button class="accept-offer"
                onclick="acceptOffer(${offer.id})">
                Accept
            </button>

            <button class="reject-offer"
                onclick="rejectOffer(${offer.id})">
                Reject
            </button>
        `
        : ""}

</div>

</div>
        `;

        container.appendChild(card);
    });

    document.getElementById("incomingEmpty").hidden = incoming.length !== 0;
}

function cancelOffer(offerId) {
    const offer = offers.find(item => item.id === offerId);

    if (!offer || offer.status !== "Pending") return;

    // Only the sender can cancel an offer.
    if (offer.senderProfile !== currentProfile) {
        alert("Only the person who sent this offer can cancel it.");
        return;
    }

    if (!confirm("Cancel this trade offer?")) return;

    offer.status = "Cancelled";

    saveData();
    renderOffers();
}


function rejectOffer(offerId) {
    const offer = offers.find(item => item.id === offerId);

    if (!offer || offer.status !== "Pending") return;

    // Only the recipient can reject an offer.
    if (offer.recipientProfile !== currentProfile) {
        alert("Only the recipient can reject this offer.");
        return;
    }

    if (!confirm("Reject this trade offer?")) return;

    offer.status = "Rejected";

    saveData();
    renderOffers();
}


function acceptOffer(offerId) {
    const offer = offers.find(item => item.id === offerId);

    if (!offer || offer.status !== "Pending") return;

    // Only the recipient can accept an offer.
    if (offer.recipientProfile !== currentProfile) {
        alert("Only the recipient can accept this offer.");
        return;
    }

    // Demonstration offers do not have a real sender account.
    if (
        offer.demo === true ||
        !offer.senderProfile ||
        !offer.recipientProfile
    ) {
        alert(
            "This is a demonstration offer and cannot complete a real trade."
        );
        return;
    }

    const senderProfile = offer.senderProfile;
    const recipientProfile = offer.recipientProfile;

    const senderName =
        senderProfile === "krystein" ? "Krystein" : "Zed";

    const recipientName = getProfileName();

    // Load both users' bookshelves.
    const senderBooks = getProfileStorage(
        senderProfile,
        "myBooks",
        []
    );

    const recipientBooks = myBooks;

    // Find the recipient's book.
    const targetBook = recipientBooks.find(
        book => String(book.id) === String(offer.targetBookId)
    );

    // Find the sender's offered books.
    const offeredBooks = offer.offeredBookIds.map(id =>
        senderBooks.find(book => String(book.id) === String(id))
    );

    if (!targetBook || offeredBooks.some(book => !book)) {
        alert(
            "One or more books are no longer available in the users' bookshelves."
        );
        return;
    }

    // Make sure the books still belong to the correct users.
    if (targetBook.owner !== recipientName) {
        alert("The requested book no longer belongs to the recipient.");
        return;
    }

    if (offeredBooks.some(book => book.owner !== senderName)) {
        alert("One or more offered books no longer belong to the sender.");
        return;
    }

    // Check for conflicting pending offers.
    const conflict = offers.some(other =>
        other.id !== offer.id &&
        other.status === "Pending" &&
        (
            String(other.targetBookId) === String(offer.targetBookId) ||
            other.offeredBookIds.some(id =>
                offer.offeredBookIds.some(
                    offeredId => String(offeredId) === String(id)
                )
            )
        )
    );

    if (conflict) {
        alert(
            "One or more books are involved in another pending offer."
        );
        return;
    }

    if (
        !confirm(
            "Accept this offer? Both users' bookshelves will be updated."
        )
    ) {
        return;
    }

    const tradedBookIds = [
        offer.targetBookId,
        ...offer.offeredBookIds
    ].map(String);

    // Create the exchanged book records.
    const bookForSender = {
        ...targetBook,
        owner: senderName
    };

    const booksForRecipient = offeredBooks.map(book => ({
        ...book,
        owner: recipientName
    }));

    // Update the sender's bookshelf.
    const updatedSenderBooks = [
        ...senderBooks.filter(book =>
            !offer.offeredBookIds.some(
                id => String(id) === String(book.id)
            )
        ),
        bookForSender
    ];

    // Update the recipient's bookshelf.
    const updatedRecipientBooks = [
        ...recipientBooks.filter(book =>
            String(book.id) !== String(offer.targetBookId)
        ),
        ...booksForRecipient
    ];

    // Update the shared marketplace.
    books = books.filter(book =>
        !tradedBookIds.includes(String(book.id))
    );

    books.unshift(bookForSender, ...booksForRecipient);

    // Update the recipient's trade history.
    const recipientTrade = {
        id: Date.now(),
        partner: senderName,
        gave: [targetBook],
        received: offeredBooks,
        cashGiven: 0,
        cashReceived: Number(offer.cash) || 0,
        date: new Date().toLocaleDateString()
    };

    // Update the sender's trade history.
    const senderHistory = getProfileStorage(
        senderProfile,
        "tradeHistory",
        []
    );

    const senderTrade = {
        id: Date.now() + 1,
        partner: recipientName,
        gave: offeredBooks,
        received: [targetBook],
        cashGiven: Number(offer.cash) || 0,
        cashReceived: 0,
        date: new Date().toLocaleDateString()
    };

    // Remove exchanged books from both wishlists.
    const senderWishlist = getProfileStorage(
        senderProfile,
        "wishlist",
        []
    );

    wishlist = wishlist.filter(book =>
        !tradedBookIds.includes(String(book.id))
    );

    const updatedSenderWishlist = senderWishlist.filter(book =>
        !tradedBookIds.includes(String(book.id))
    );

    // Update the active recipient's data.
    myBooks = updatedRecipientBooks;
    tradeHistory.unshift(recipientTrade);

    // Save the sender's updated data.
    setProfileStorage(
        senderProfile,
        "myBooks",
        updatedSenderBooks
    );

    setProfileStorage(
        senderProfile,
        "tradeHistory",
        [senderTrade, ...senderHistory]
    );

    setProfileStorage(
        senderProfile,
        "wishlist",
        updatedSenderWishlist
    );

    // Update the offer status.
    offer.status = "Accepted";

    // Save the active recipient's data and shared marketplace.
    saveData();

    // Refresh the displayed pages.
    renderBooks();
    renderMyBooks();
    renderWishlist();
    renderOffers();
    renderTradeHistory();

    alert(
        "Trade accepted! Both users' bookshelves and trade histories have been updated."
    );
}
// TRADE HISTORY

function renderTradeHistory() {
    const container = document.getElementById("tradeHistoryList");
    const emptyState = document.getElementById("tradeHistoryEmpty");

    container.innerHTML = "";

    tradeHistory.forEach(trade => {
        const card = document.createElement("div");
        card.className = "offer-card";

        card.innerHTML = `
            <div class="offer-card-header">
                <h3>Trade with ${escapeHTML(trade.partner)}</h3>
                <span class="offer-status accepted">
                    Completed
                </span>
            </div>

            <div class="offer-exchange">

                <div class="exchange-column">
                    <h4>YOU GAVE</h4>
                    ${trade.gave.map(book => getOfferBookHTML(book)).join("")}
                    ${trade.cashGiven > 0
                        ? `<div class="offer-cash">+ ₱${trade.cashGiven.toLocaleString("en-PH")}</div>`
                        : ""}
                </div>

                <div class="exchange-column">
                    <h4>YOU RECEIVED</h4>
                    ${trade.received.map(book => getOfferBookHTML(book)).join("")}
                    ${trade.cashReceived > 0
                        ? `<div class="offer-cash">+ ₱${trade.cashReceived.toLocaleString("en-PH")}</div>`
                        : ""}
                </div>

            </div>

            <p class="offer-meta">
                Completed: ${escapeHTML(trade.date)}
            </p>
        `;

        container.appendChild(card);
    });

    emptyState.hidden = tradeHistory.length !== 0;
}
// MESSAGING SYSTEM

function initializeMessages() {
    if (conversations.length === 0) {
        conversations = [{
            id: 1,
            partner: "Sofia",
            book: "The Love Hypothesis",
            participants: ["zed"],
            ownerProfile: "zed",
            messages: [
                {
                    sender: "Sofia",
                    senderProfile: null,
                    text: "Hi! I saw your book listing and I'm interested in trading.",
                    time: new Date().toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit"
                    })
                },
                {
                    sender: "Zed",
                    senderProfile: "zed",
                    text: "Hi! Sure, what book are you interested in offering?",
                    time: new Date().toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit"
                    })
                }
            ]
        }];

        saveConversations();
    }
}

// DELETE CONVERSATION FOR THE CURRENT PROFILE ONLY

function getHiddenConversations() {
    return loadStorage(
        `bookloop_profile_${currentProfile}_hiddenConversations`,
        []
    );
}

function deleteConversationForMe(conversationId) {
    const conversation = conversations.find(
        item => String(item.id) === String(conversationId)
    );

    if (!conversation) return;

    if (!confirm(
        `Hide your conversation about "${conversation.book}"? The other profile will still see it.`
    )) return;

    const hiddenConversations = getHiddenConversations();

    if (!hiddenConversations.some(
        id => String(id) === String(conversationId)
    )) {
        hiddenConversations.push(conversationId);
    }

    localStorage.setItem(
        `bookloop_profile_${currentProfile}_hiddenConversations`,
        JSON.stringify(hiddenConversations)
    );

    if (String(activeConversationId) === String(conversationId)) {
        activeConversationId = null;
    }

    renderMessages();
}

function saveConversations() {
    localStorage.setItem(
        "bookloop_shared_conversations",
        JSON.stringify(conversations)
    );
}

function getConversationPartnerName(conversation) {
    const participants = Array.isArray(conversation.participants)
        ? conversation.participants
        : [];

    const otherProfile = participants.find(
        profile => profile !== currentProfile
    );

    if (otherProfile === "zed") return "Zed";
    if (otherProfile === "krystein") return "Krystein";

    return conversation.partner || "Reader";
}

function renderMessages() {
    renderConversationList();

    const chatWindow = document.getElementById("chatWindow");

    if (activeConversationId === null) {
        
        chatWindow.innerHTML = `
            <div class="chat-empty-state">
                <h3>Select a conversation</h3>
                <p>Choose a conversation to start messaging.</p>
            </div>
        `;
        return;
    }

const conversation = conversations.find(
    item => item.id === activeConversationId
);

if (
    !conversation ||
    !conversation.participants.includes(currentProfile)
) {
    activeConversationId = null;
    renderMessages();
    return;
}

const partnerName = getConversationPartnerName(conversation);

chatWindow.innerHTML = `
        <div class="chat-content">

            <div class="chat-header">
                <div class="chat-avatar">
                    ${escapeHTML(
                        partnerName.charAt(0).toUpperCase()
                    )}
                </div>

                <div>
                    <h3>${escapeHTML(partnerName)}</h3>
                    <p>Discussing: ${escapeHTML(conversation.book)}</p>
                </div>
            </div>

            <div class="chat-messages" id="chatMessages">
                ${conversation.messages.map(message => {
                    const isSent =
                    message.senderProfile === currentProfile ||
                     (!message.senderProfile && message.sender === getProfileName());
console.log("MESSAGE DEBUG:", {
    activeProfile: currentProfile,
    profileName: getProfileName(),
    messageSender: message.sender,
    messageSenderProfile: message.senderProfile,
    isSent: isSent
});
                    return `
                        <div class="message-row ${isSent ? "sent" : "received"}">
                            <div class="message-bubble">
                                <p>${escapeHTML(message.text)}</p>
                                <span>${escapeHTML(message.time)}</span>
                            </div>
                        </div>
                    `;
                }).join("")}
            </div>

            <form class="chat-input-area" id="chatForm">
                <input
                    type="text"
                    id="chatMessageInput"
                    placeholder="Write a message..."
                    autocomplete="off"
                    required
                >

                <button type="submit">Send</button>
            </form>

        </div>
    `;

    const chatMessages = document.getElementById("chatMessages");
    chatMessages.scrollTop = chatMessages.scrollHeight;

    document.getElementById("chatForm").addEventListener(
        "submit",
        function(event) {
            event.preventDefault();

            const input = document.getElementById("chatMessageInput");
            const messageText = input.value.trim();

            if (!messageText) return;

            conversation.messages.push({
                sender: getProfileName(),
                senderProfile: currentProfile,
                text: messageText,
                time: new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit"
                })
            });

            saveConversations();
            renderMessages();
        }
    );
}

function renderConversationList() {
    const container = document.getElementById("conversationList");
    const hiddenConversations = getHiddenConversations();

    const visibleConversations = conversations.filter(conversation =>
        Array.isArray(conversation.participants) &&
        conversation.participants.includes(currentProfile) &&
        !hiddenConversations.some(
            id => String(id) === String(conversation.id)
        )
    );

    if (visibleConversations.length === 0) {
        container.innerHTML = `
            <div class="messages-placeholder">
                <h3>No conversations yet</h3>
                <p>Your conversations with other readers will appear here.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = visibleConversations.map(conversation => {
        const partnerName = getConversationPartnerName(conversation);

        const lastMessage = conversation.messages.length > 0
            ? conversation.messages[conversation.messages.length - 1]
            : null;

        const lastMessageIsMine = lastMessage && (
            lastMessage.senderProfile
                ? lastMessage.senderProfile === currentProfile
                : lastMessage.sender === getProfileName()
        );

        return `
            <div class="conversation-item ${
                activeConversationId === conversation.id ? "active" : ""
            }"
                onclick="openConversation(${conversation.id})">

                <div class="conversation-avatar">
                    ${escapeHTML(partnerName.charAt(0).toUpperCase())}
                </div>

                <div class="conversation-details">
                    <h4>${escapeHTML(partnerName)}</h4>

                    <p class="conversation-book">
                        ${escapeHTML(conversation.book)}
                    </p>

                    <p class="conversation-preview">
                        ${lastMessage
                            ? `${lastMessageIsMine ? "You: " : ""}${escapeHTML(lastMessage.text)}`
                            : "No messages yet"}
                    </p>
                </div>

                ${lastMessage
                    ? `<span class="conversation-time">${escapeHTML(lastMessage.time)}</span>`
                    : ""}

                <button
                    type="button"
                    class="delete-conversation-button"
                    onclick="event.stopPropagation(); deleteConversationForMe(${conversation.id})">
                    Delete
                </button>

            </div>
        `;
    }).join("");
}

function openConversation(conversationId) {
    activeConversationId = conversationId;
    renderMessages();
}
function messageOfferPartner(offerId) {
    const offer = offers.find(item => item.id === offerId);

    if (!offer) return;

    let partnerName;
    let partnerProfile;

    if (offer.senderProfile === currentProfile) {
        // The sender is messaging the recipient.
        partnerName = offer.owner;
        partnerProfile = offer.recipientProfile;
    } else if (offer.recipientProfile === currentProfile) {
        // The recipient is messaging the sender.
        partnerName = offer.senderName || offer.owner;
        partnerProfile = offer.senderProfile;
    } else if (offer.demo === true) {
        partnerName = offer.owner;
        partnerProfile = null;
    } else {
        alert("You are not a participant in this offer.");
        return;
    }

    const targetBook = getBook(offer.targetBookId);

    const bookTitle = targetBook
        ? targetBook.title
        : "Book trade";

    // Find an existing conversation between these two profiles
    // about this book.
    let conversation = conversations.find(item =>
        item.book === bookTitle &&
        item.participants.includes(currentProfile) &&
        (
            partnerProfile
                ? item.participants.includes(partnerProfile)
                : item.partner === partnerName
        )
    );

    // Create a conversation if one does not exist.
    if (!conversation) {
        conversation = {
            id: Date.now(),
            partner: partnerName,
            book: bookTitle,
            participants: partnerProfile
                ? [currentProfile, partnerProfile]
                : [currentProfile],
            messages: []
        };

        conversations.unshift(conversation);
        saveConversations();
    }

    activeConversationId = conversation.id;

    navigateTo("messages");
    renderMessages();
}
// PROFILE SWITCHING

function switchProfile(profile) {
    console.log("SWITCH PROFILE CALLED:", profile);
    if (!["zed", "krystein"].includes(profile)) return;

    // Save the current profile's data before switching.
    saveData();
    saveConversations();

    // Change the active profile.
    currentProfile = profile;
    console.log("CURRENT PROFILE AFTER SWITCH:", currentProfile);
    localStorage.setItem("bookloop_activeProfile", currentProfile);

    // Load the selected profile's personal data.
    myBooks = loadProfileStorage("myBooks", null, []);
    wishlist = loadProfileStorage("wishlist", null, []);
    tradeHistory = loadProfileStorage("tradeHistory", null, []);

    activeConversationId = null;
    // Update the profile display.
    profileSwitcher.value = currentProfile;
    profileAvatar.textContent = getProfileName().charAt(0);

    // Refresh the displayed information.
    renderBooks();
    renderMyBooks();
    renderWishlist();
    renderOffers();
    renderTradeHistory();
    renderMessages();
}

profileSwitcher.value = currentProfile;
profileAvatar.textContent = getProfileName().charAt(0);

profileSwitcher.addEventListener("change", function() {
    switchProfile(this.value);
});

// CREATE DEMO CONVERSATION IF NEEDED
initializeMessages();
// INITIALIZE

renderBooks();
renderMyBooks();
renderWishlist();
renderOffers();
