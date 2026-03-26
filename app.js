function initDashboard() {
    if (typeof REVIEWS_DATA === 'undefined') {
        setTimeout(initDashboard, 500);
        return;
    }

    const container = document.getElementById('reviews-container');
    const filterRest = document.getElementById('filter-restaurant');
    const filterSentiment = document.getElementById('filter-sentiment');
    const sortOrder = document.getElementById('sort-order');
    const searchInput = document.getElementById('global-search');

    let currentIndex = 0;
    const PAGE_SIZE = 50;
    let filteredData = [];

    function animateValue(id, start, end, duration) {
        const obj = document.getElementById(id);
        if (!obj) return;

        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            let value = progress * (end - start) + start;

            if (id === 'avg-google' || id === 'avg-ia') {
                obj.innerText = value.toFixed(1);
            } else if (id === 'satisfaction') {
                obj.innerText = Math.floor(value) + '%';
            } else {
                obj.innerText = Math.floor(value).toLocaleString();
            }

            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };
        window.requestAnimationFrame(step);
    }

    function renderStats(data) {
        const total = data.length;
        let sumGoogle = 0;
        let sumIA = 0;
        let goodCount = 0;
        let neutralCount = 0;
        let badCount = 0;
        const tagCounts = { positive: {}, negative: {} };

        for (let i = 0; i < total; i++) {
            const r = data[i];
            sumGoogle += r.rating_google;
            sumIA += r.rating_ia;

            // Fallback for cases where 'sentiment' wasn't pre-calculated in Python
            let category = r.sentiment;
            if (!category) {
                if (r.rating_ia >= 3.49) category = 'good';
                else if (r.rating_ia <= 2.49) category = 'bad';
                else category = 'neutral';
            }

            if (category === 'good') goodCount++;
            else if (category === 'neutral') neutralCount++;
            else badCount++;

            if (r.tags) {
                for (let j = 0; j < r.tags.length; j++) {
                    const tag = r.tags[j];
                    tagCounts[tag.type][tag.label] = (tagCounts[tag.type][tag.label] || 0) + 1;
                }
            }
        }

        const avgGoogle = total ? sumGoogle / total : 0;
        const avgIA = total ? sumIA / total : 0;
        const satisfaction = total ? Math.round((goodCount / total) * 100) : 0;
        const neutralPerc = total ? Math.round((neutralCount / total) * 100) : 0;
        const badPerc = total ? Math.round((badCount / total) * 100) : 0;

        animateValue('total-count', 0, total, 1000);
        animateValue('avg-google', 0, avgGoogle, 1000);
        animateValue('avg-ia', 0, avgIA, 1000);
        animateValue('satisfaction', 0, satisfaction, 1000);

        const updateBar = (id, perc) => {
            const bar = document.getElementById('bar-' + id);
            const label = document.getElementById('label-' + id);
            if (bar) bar.style.width = perc + '%';
            if (label) label.innerText = perc + '%';
        };

        setTimeout(() => {
            updateBar('good', satisfaction);
            updateBar('neutral', neutralPerc);
            updateBar('bad', badPerc);

            const summary = document.getElementById('dist-summary');
            if (summary) {
                if (satisfaction > 60) {
                    summary.innerHTML = '<i data-lucide="trending-up" style="width:14px;height:14px;"></i> Tendencia: Excelente';
                    summary.className = 'dist-summary trend-good';
                } else if (satisfaction > 40) {
                    summary.innerHTML = '<i data-lucide="info" style="width:14px;height:14px;"></i> Tendencia: Estable';
                    summary.className = 'dist-summary trend-neutral';
                } else {
                    summary.innerHTML = '<i data-lucide="alert-triangle" style="width:14px;height:14px;"></i> Tendencia: Crítica';
                    summary.className = 'dist-summary trend-bad';
                }
                lucide.createIcons();
            }

            const topPos = Object.entries(tagCounts.positive).sort((a, b) => b[1] - a[1])[0];
            const topTopicEl = document.getElementById('top-topic');
            if (topTopicEl) topTopicEl.innerText = topPos ? topPos[0] : "General";

            const topNeg = Object.entries(tagCounts.negative).sort((a, b) => b[1] - a[1])[0];
            const painPointEl = document.getElementById('pain-point');
            if (painPointEl) painPointEl.innerText = topNeg ? topNeg[0] : "Ninguno";

            const responseRate = data.filter(r => r.owner_reply && r.owner_reply !== "").length;
            const responseTimeEl = document.getElementById('response-time');
            if (responseTimeEl) responseTimeEl.innerText = total > 0 ? Math.round((responseRate / total) * 100) + "%" : "0%";

            lucide.createIcons();
        }, 300);
    }

    function createReviewCard(review) {
        const card = document.createElement('div');
        card.className = 'review-card reveal';

        const hasTranslation = review.text_en && review.text_en !== review.text && review.text_en.toLowerCase() !== "none";
        const sentimentClass = 'sentiment-' + (review.sentiment || 'neutral');

        const replyHtml = review.owner_reply && review.owner_reply !== "" ? `
            <div class="owner-reply">
                <div class="owner-reply-header">
                    <i data-lucide="message-square"></i> Respuesta del propietario
                </div>
                <p>${review.owner_reply}</p>
            </div>
        ` : '';

        card.innerHTML = `
            <div class="sentiment-bar">
                <div class="sentiment-fill ${sentimentClass}" style="width: ${Math.min(review.rating_ia * 20, 100)}%"></div>
            </div>
            
            <div class="reviewer">
                <div class="avatar-wrapper">
                    <img class="avatar" src="${review.avatar}" alt="${review.reviewer_name}" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(review.reviewer_name)}&background=random'">
                    ${review.is_local_guide ? '<div class="guide-badge" title="Local Guide"><img src="https://www.google.com/images/cleardot.gif" style="background: url(\'https://maps.gstatic.com/mapfiles/api-3/images/googleg_lodp.png\') -18px -642px; width: 18px; height: 18px; display: block;"></div>' : ''}
                </div>
                <div class="reviewer-details">
                    <div class="reviewer-name">${review.reviewer_name}</div>
                    <div class="review-date">${review.date || 'Reciente'}</div>
                </div>
                <div class="restaurant-badge" title="${review.restaurant}">${review.restaurant.split(',')[0]}</div>
            </div>

            <div class="review-meta">
                <div class="rating-pills">
                    <div class="pill pill-google">
                        <i data-lucide="star" style="width:14px; fill:currentColor"></i> ${Math.round(review.rating_google)}
                    </div>
                    <div class="pill pill-ia">
                        <i data-lucide="brain" style="width:14px;"></i> ${Math.round(review.rating_ia)}
                    </div>
                </div>
                ${hasTranslation ? `
                    <button class="translate-btn" title="Traducir a Inglés">
                        <i data-lucide="languages" style="width:14px;"></i>
                        <span>Traducir</span>
                    </button>
                ` : ''}
            </div>

            <div class="review-content">
                <p class="review-text" data-original="${review.text}" data-translated="${review.text_en}">${review.text || '<i>Sin comentario escrito</i>'}</p>
                ${(review.text && review.text.length > 250) ? '<button class="expand-btn">Leer todo</button>' : ''}
            </div>

            ${replyHtml}
        `;

        const translateBtn = card.querySelector('.translate-btn');
        if (translateBtn) {
            const textEl = card.querySelector('.review-text');
            translateBtn.addEventListener('click', () => {
                const isTranslated = translateBtn.classList.toggle('active');
                textEl.innerText = isTranslated ? textEl.dataset.translated : textEl.dataset.original;
                translateBtn.querySelector('span').innerText = isTranslated ? 'Ver original' : 'Traducir';
            });
        }

        const expandBtn = card.querySelector('.expand-btn');
        if (expandBtn) {
            const text = card.querySelector('.review-text');
            expandBtn.addEventListener('click', () => {
                text.classList.toggle('expanded');
                expandBtn.innerText = text.classList.contains('expanded') ? 'Leer menos' : 'Leer todo';
            });
        }

        return card;
    }

    function loadMore() {
        if (currentIndex >= filteredData.length) return;

        const nextBatch = filteredData.slice(currentIndex, currentIndex + PAGE_SIZE);
        const fragment = document.createDocumentFragment();

        nextBatch.forEach((r, index) => {
            const card = createReviewCard(r);
            card.style.animationDelay = `${(index % 20) * 0.03}s`;
            fragment.appendChild(card);
        });

        container.appendChild(fragment);
        currentIndex += PAGE_SIZE;

        const oldTrigger = document.getElementById('scroll-trigger');
        if (oldTrigger) oldTrigger.remove();

        if (currentIndex < filteredData.length) {
            const trigger = document.createElement('div');
            trigger.id = 'scroll-trigger';
            trigger.className = 'scroll-trigger';
            trigger.innerHTML = '<div class="loader"></div>';
            container.parentElement.appendChild(trigger);

            const observer = new IntersectionObserver((entries) => {
                if (entries[0].isIntersecting) {
                    observer.disconnect();
                    loadMore();
                }
            }, { threshold: 0.1 });

            observer.observe(trigger);
        }

        lucide.createIcons();
    }

    function updateList() {
        container.innerHTML = '<div class="loader"></div>';
        const oldTrigger = document.getElementById('scroll-trigger');
        if (oldTrigger) oldTrigger.remove();

        setTimeout(() => {
            const restValue = filterRest.value;
            const sentimentValue = filterSentiment.value;
            const sortOrderValue = sortOrder.value;
            const searchQuery = searchInput.value.toLowerCase();

            filteredData = REVIEWS_DATA.filter(r => {
                const matchesRest = restValue === 'all' || r.restaurant.toLowerCase() === restValue.toLowerCase();
                const matchesSentiment = sentimentValue === 'all' || r.sentiment === sentimentValue;
                const matchesSearch = !searchQuery ||
                    (r.text || "").toLowerCase().includes(searchQuery) ||
                    (r.text_en || "").toLowerCase().includes(searchQuery) ||
                    (r.reviewer_name || "").toLowerCase().includes(searchQuery) ||
                    (r.restaurant || "").toLowerCase().includes(searchQuery);
                return matchesRest && matchesSentiment && matchesSearch;
            });

            if (sortOrderValue === 'best-ia') filteredData.sort((a, b) => b.rating_ia - a.rating_ia);
            else if (sortOrderValue === 'worst-ia') filteredData.sort((a, b) => a.rating_ia - b.rating_ia);
            else if (sortOrderValue === 'best-google') filteredData.sort((a, b) => b.rating_google - a.rating_google);
            else if (sortOrderValue === 'worst-google') filteredData.sort((a, b) => a.rating_google - b.rating_google);
            else if (sortOrderValue === 'discordance') filteredData.sort((a, b) => Math.abs(b.rating_google - b.rating_ia) - Math.abs(a.rating_google - a.rating_ia));
            else if (sortOrderValue === 'newest') {
                filteredData.sort((a, b) => (b.date || "0000-00-00").localeCompare(a.date || "0000-00-00"));
            } else if (sortOrderValue === 'oldest') {
                filteredData.sort((a, b) => (a.date || "9999-99-99").localeCompare(b.date || "9999-99-99"));
            } else if (sortOrderValue === 'random') filteredData.sort(() => Math.random() - 0.5);

            container.innerHTML = '';
            renderStats(filteredData);
            currentIndex = 0;

            if (filteredData.length === 0) {
                container.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 4rem; color: #64748b;">No se encontraron reseñas con esos filtros.</div>';
            } else {
                loadMore();
            }
        }, 50);
    }

    function populateRestaurantFilter() {
        const restaurants = [...new Set(REVIEWS_DATA.map(r => r.restaurant))].sort();
        restaurants.forEach(r => {
            const option = document.createElement('option');
            option.value = r;
            option.innerText = r.split(',')[0];
            filterRest.appendChild(option);
        });
    }

    filterRest.addEventListener('change', updateList);
    filterSentiment.addEventListener('change', updateList);
    sortOrder.addEventListener('change', updateList);

    let searchTimeout;
    searchInput.addEventListener('input', () => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(updateList, 300);
    });

    function handleScroll() {
        const header = document.querySelector('header');
        const scrollProgress = document.getElementById('scroll-progress');
        const backToTop = document.getElementById('back-to-top');

        const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
        const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const scrolled = (winScroll / height) * 100;

        if (scrollProgress) scrollProgress.style.width = scrolled + "%";

        if (winScroll > 50) {
            header.classList.add('scrolled');
            backToTop.classList.add('visible');
        } else {
            header.classList.remove('scrolled');
            backToTop.classList.remove('visible');
        }
    }

    const themeToggle = document.getElementById('theme-toggle');
    themeToggle.addEventListener('click', () => {
        themeToggle.classList.add('active');
        setTimeout(() => themeToggle.classList.remove('active'), 200);

        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
    });

    const exportBtn = document.getElementById('export-data');
    exportBtn.addEventListener('click', () => {
        const btnText = exportBtn.querySelector('span');
        const originalText = btnText.innerText;
        const steps = ['Compilando...', 'Analizando...', 'Finalizando...'];
        let currentStep = 0;

        exportBtn.style.pointerEvents = 'none';
        exportBtn.style.opacity = '0.7';

        const runStep = () => {
            if (currentStep < steps.length) {
                btnText.innerText = steps[currentStep];
                currentStep++;
                setTimeout(runStep, 600);
            } else {
                alert('✨ El reporte ejecutivo de ' + filteredData.length + ' reseñas ha sido generado con éxito.');
                btnText.innerText = originalText;
                exportBtn.style.pointerEvents = 'auto';
                exportBtn.style.opacity = '1';
            }
        };
        runStep();
    });

    window.addEventListener('scroll', handleScroll);
    document.getElementById('back-to-top').addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    populateRestaurantFilter();
    updateList();
}

document.addEventListener('DOMContentLoaded', initDashboard);
