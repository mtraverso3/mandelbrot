//! Finds the inside of areas in the set from their outline, as those points take the most
//! iterations of all.
//!
//! The Mandelbrot set has no holes, and neither do the points that take more than any number of
//! iterations to escape: where |z_n|, a polynomial in c, is small all along a closed curve, it is
//! small everywhere inside. So once every pixel around a rectangle is in the set, the rest of it is
//! too, but for gaps that lead inside between two pixels. Those only get thinner further in, so
//! looking at the next few pixels as well has found them in every view tried. None of this holds for
//! the folded fractals, which are no polynomials.

use crate::render::Escape;

/// Rectangles start out as squares of this many pixels a side.
pub(crate) const TILE: usize = 64;
/// Rectangles this narrow are not split any further, as their outline is most of them.
const NARROW: usize = 2 * RINGS + 2;
/// How many pixels around a rectangle have to be in the set.
const RINGS: usize = 3;

#[derive(Clone, Copy, PartialEq)]
enum State {
    Unknown,
    InSet,
    Escaped,
}

/// The pixels from the first to the last column and row, with both of them.
#[derive(Clone, Copy)]
struct Rect {
    left: usize,
    top: usize,
    right: usize,
    bottom: usize,
}

impl Rect {
    /// Neighbors on the outline follow each other, as they take about as many iterations.
    fn outline(self) -> impl Iterator<Item = Pixel> {
        let Self {
            left,
            top,
            right,
            bottom,
        } = self;
        let across = (left..=right).map(move |x| (x, top));
        let down = (top + 1..=bottom).map(move |y| (right, y));
        let back = (left..right).rev().map(move |x| (x, bottom));
        let up = (top + 1..bottom).rev().map(move |y| (left, y));
        let back = back.filter(move |_| bottom > top);
        let up = up.filter(move |_| right > left);
        across.chain(down).chain(back).chain(up)
    }

    /// Without its outline, which has to leave some of it.
    fn inset(self) -> Self {
        Self {
            left: self.left + 1,
            top: self.top + 1,
            right: self.right - 1,
            bottom: self.bottom - 1,
        }
    }

    fn inside(self) -> impl Iterator<Item = Pixel> {
        (self.top + 1..self.bottom)
            .flat_map(move |y| (self.left + 1..self.right).map(move |x| (x, y)))
    }

    /// Two halves that share the pixels between them.
    fn halves(self) -> [Self; 2] {
        if self.right - self.left >= self.bottom - self.top {
            let middle = (self.left + self.right) / 2;
            [
                Self {
                    right: middle,
                    ..self
                },
                Self {
                    left: middle,
                    ..self
                },
            ]
        } else {
            let middle = (self.top + self.bottom) / 2;
            [
                Self {
                    bottom: middle,
                    ..self
                },
                Self {
                    top: middle,
                    ..self
                },
            ]
        }
    }
}

/// A pixel's column and row.
pub(crate) type Pixel = (usize, usize);

/// Finds the escapes of pixels of the picture, passing them on with their indices.
pub(crate) type Iterate<'a> = dyn Fn(&[Pixel], &mut dyn FnMut(usize, Option<&Escape>)) + Sync + 'a;

/// Part of a picture, up to [`TILE`] pixels a side.
pub(crate) struct Tile<'a, T, P> {
    /// Whole rows of the picture, with those of the tile
    rows: &'a mut [T],
    row_len: usize,
    /// The tile's first pixel, and that of `rows`
    left: usize,
    top: usize,
    /// What is known of each pixel
    states: [[State; TILE]; TILE],
    batch: Vec<Pixel>,
    /// What to store for the escape of a pixel
    value: &'a P,
    iterate: &'a Iterate<'a>,
}

impl<'a, T, P> Tile<'a, T, P>
where
    P: Fn(Option<&Escape>) -> T,
{
    /// The tile from column `left` on, as high as `rows`, which start at row `top`.
    pub(crate) fn new(
        (left, top): Pixel,
        rows: &'a mut [T],
        row_len: usize,
        value: &'a P,
        iterate: &'a Iterate<'a>,
    ) -> Self {
        Self {
            rows,
            row_len,
            left,
            top,
            states: [[State::Unknown; TILE]; TILE],
            batch: Vec::with_capacity(TILE * TILE),
            value,
            iterate,
        }
    }

    /// Finds every pixel, without iterating those inside of areas in the set if `has_no_holes`.
    pub(crate) fn render(mut self, has_no_holes: bool) {
        let right = TILE.min(self.row_len - self.left) - 1;
        let bottom = self.rows.len() / self.row_len - 1;
        if has_no_holes {
            self.finish(Rect {
                left: 0,
                top: 0,
                right,
                bottom,
            });
        } else {
            self.follow((0..=bottom).flat_map(|y| (0..=right).map(move |x| (x, y))));
        }
    }

    fn finish(&mut self, rect: Rect) {
        self.follow(rect.outline());
        let narrow = (rect.right - rect.left).min(rect.bottom - rect.top) < NARROW;
        if !narrow && self.is_enclosed(rect) {
            for (x, y) in rect.inside() {
                if self.states[y][x] == State::Unknown {
                    self.states[y][x] = State::InSet;
                    self.rows[y * self.row_len + self.left + x] = (self.value)(None);
                }
            }
            return;
        }
        let is_in_set = |(x, y): Pixel| self.states[y][x] == State::InSet;
        if narrow || !rect.outline().any(is_in_set) {
            self.follow(rect.inside());
            return;
        }
        for half in rect.halves() {
            self.finish(half);
        }
    }

    /// Whether `rect` has an outline in the set, `RINGS` pixels thick.
    fn is_enclosed(&mut self, mut rect: Rect) -> bool {
        for ring in 0..RINGS {
            if ring > 0 {
                rect = rect.inset();
                self.follow(rect.outline());
            }
            if !rect
                .outline()
                .all(|(x, y)| self.states[y][x] == State::InSet)
            {
                return false;
            }
        }
        true
    }

    /// Iterates those of `pixels` that are still unknown.
    fn follow(&mut self, pixels: impl Iterator<Item = Pixel>) {
        let Self {
            rows,
            row_len,
            left,
            top,
            states,
            batch,
            value,
            iterate,
        } = self;
        batch.clear();
        batch.extend(
            pixels
                .filter(|&(x, y)| states[y][x] == State::Unknown)
                .map(|(x, y)| (*left + x, *top + y)),
        );
        iterate(batch, &mut |index, escape| {
            let (x, y) = batch[index];
            rows[(y - *top) * *row_len + x] = value(escape);
            states[y - *top][x - *left] = match escape {
                Some(_) => State::Escaped,
                None => State::InSet,
            };
        });
    }
}
