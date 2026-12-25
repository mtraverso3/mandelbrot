import { hash } from './url.js';
import { formatZoom } from './view.js';

// Places saved in this browser, latest first: `{ id, name, hash, picture }`, with the link to one
// and a small picture of it as a data URL.

const KEY = 'places';
const PICTURE_WIDTH = 128;
const PICTURE_HEIGHT = 80;

const $ = (id) => document.getElementById(id);

function load() {
    try {
        const places = JSON.parse(localStorage.getItem(KEY));
        const valid = ({ id, name, hash, picture }) => [id, name, hash, picture].every((field) => typeof field === 'string')
            && picture.startsWith('data:image/');
        return Array.isArray(places) ? places.filter((place) => place && valid(place)) : [];
    } catch {
        return [];
    }
}

// Returns whether the browser had room for them
function store(places) {
    try {
        localStorage.setItem(KEY, JSON.stringify(places));
        return true;
    } catch {
        return false;
    }
}

// The middle of `canvas`, as much as fits the shape of a small picture
function pictureOf(canvas) {
    const small = document.createElement('canvas');
    small.width = PICTURE_WIDTH;
    small.height = PICTURE_HEIGHT;
    const scale = Math.min(canvas.width / PICTURE_WIDTH, canvas.height / PICTURE_HEIGHT);
    const [width, height] = [PICTURE_WIDTH * scale, PICTURE_HEIGHT * scale];
    const context = small.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(
        canvas, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height,
        0, 0, PICTURE_WIDTH, PICTURE_HEIGHT,
    );
    return small.toDataURL('image/jpeg', 0.8);
}

function row(place, open) {
    const item = document.createElement('li');
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'place';
    go.title = 'Go to this place';
    go.setAttribute('aria-label', `Go to ${place.name}`);
    const picture = document.createElement('img');
    picture.src = place.picture;
    picture.alt = '';
    go.append(picture);
    go.addEventListener('click', () => open(place.hash));

    const name = document.createElement('input');
    name.value = place.name;
    name.maxLength = 80;
    name.setAttribute('aria-label', 'Name of the place');
    name.addEventListener('change', () => {
        const renamed = name.value.trim() || place.name;
        change((places) => places.map((other) => (other.id === place.id ? { ...other, name: renamed } : other)));
    });

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '✕';
    remove.title = 'Remove this place';
    remove.setAttribute('aria-label', `Remove ${place.name}`);
    remove.addEventListener('click', () => change((places) => places.filter((other) => other.id !== place.id)));
    item.append(go, name, remove);
    return item;
}

let show = () => {};

// Starts from what is stored, which another tab may have changed
function change(edit) {
    const stored = store(edit(load()));
    $('places-full').hidden = stored;
    show();
}

/**
 * Connects the saved places in the panel to `state`, the picture on `canvas` and `open(hash)`,
 * which shows a link's view.
 */
export function setupPlaces(state, canvas, open) {
    show = () => {
        const places = load();
        $('places-list').replaceChildren(...places.map((place) => row(place, open)));
        $('places-list').hidden = places.length === 0;
    };
    $('save-place').addEventListener('click', () => {
        const preset = $('preset').value;
        const place = {
            id: `${Date.now()}-${Math.random()}`,
            name: preset === 'custom' ? `Zoom ${formatZoom(state.view.zoom)}` : preset,
            hash: hash(state),
            picture: pictureOf(canvas),
        };
        change((places) => [place, ...places]);
    });
    window.addEventListener('storage', ({ key }) => {
        if (key === KEY || key === null) show();
    });
    show();
}
