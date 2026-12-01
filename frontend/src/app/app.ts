import { Component, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface Review {
  _id: string;
  restaurant: string;
  dish: string;
  price: number;
  rating: number;
  comment: string;
  createdAt?: string;
}

@Component({
  selector: 'app-root',
  imports: [CurrencyPipe, DatePipe, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  readonly sessionLoading = signal(true);
  readonly currentUser = signal<{ id: string; name: string; email: string } | null>(null);
  readonly csrfToken = signal('');
  readonly authMode = signal<'login' | 'register' | null>(null);
  readonly authBusy = signal(false);
  readonly authError = signal('');

  name = '';
  email = '';
  password = '';

  readonly reviewFormOpen = signal(false);
  readonly editingReviewId = signal<string | null>(null);
  readonly reviewSaving = signal(false);
  readonly reviewError = signal('');
  readonly reviewNotice = signal('');

  formRestaurant = '';
  formDish = '';
  formPrice = 0;
  formRating = 5;
  formComment = '';

  readonly reviews = signal<Review[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  ngOnInit(): void {
    void this.loadReviews();
    void this.loadSession();
  }

  async loadReviews(): Promise<void> {
    this.loading.set(true);
    this.error.set('');

    try {
      const response = await fetch('/api/reviews', {
        credentials: 'same-origin'
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data: unknown = await response.json();

      if (!Array.isArray(data)) {
        throw new Error('Unexpected API response');
      }

      this.reviews.set(data as Review[]);
    } catch {
      this.error.set(
        'Could not load reviews. Check that Express is running.'
      );
    } finally {
      this.loading.set(false);
    }
  }

  async loadSession(): Promise<void> {
    try {
      const response = await fetch('/api/session', {
        credentials: 'same-origin',
        cache: 'no-store'
      });

      if (!response.ok) {
        throw new Error('Session unavailable');
      }

      const session = await response.json();

      this.currentUser.set(
        session.authenticated ? session.user : null
      );

      this.csrfToken.set(session.csrfToken || '');
    } catch {
      this.currentUser.set(null);
      this.csrfToken.set('');
      this.authError.set(
        'Could not connect to the login server.'
      );
    } finally {
      this.sessionLoading.set(false);
    }
  }

  showAuth(mode: 'login' | 'register'): void {
    this.authMode.set(mode);
    this.authError.set('');
    this.password = '';

    if (mode === 'login') {
      this.name = '';
    }
  }

  closeAuth(): void {
    this.authMode.set(null);
    this.authError.set('');
    this.password = '';
  }

  async submitAuth(): Promise<void> {
    const mode = this.authMode();

    if (!mode || this.authBusy()) return;

    this.authBusy.set(true);
    this.authError.set('');

    try {
      if (!this.csrfToken()) {
        throw new Error('Session not ready. Refresh the page.');
      }

      const body = new URLSearchParams();

      body.set('_csrf', this.csrfToken());
      body.set('email', this.email.trim());
      body.set('password', this.password);

      if (mode === 'register') {
        body.set('name', this.name.trim());
      }

      const response = await fetch(
        mode === 'login' ? '/login' : '/register',
        {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: body.toString()
        }
      );

      if (!response.ok) {
        if (response.status === 403) {
          throw new Error(
            'Session expired. Refresh the page and try again.'
          );
        }

        throw new Error(
          mode === 'login'
            ? 'Invalid email or password.'
            : 'Registration failed. Check your details or email.'
        );
      }

      await this.loadSession();

      if (!this.currentUser()) {
        throw new Error(
          'Login was not confirmed. Please try again.'
        );
      }

      this.closeAuth();
      this.email = '';
      this.name = '';
    } catch (error) {
      this.authError.set(
        error instanceof Error
          ? error.message
          : 'Something went wrong.'
      );
    } finally {
      this.password = '';
      this.authBusy.set(false);
    }
  }

  async logout(): Promise<void> {
    if (this.authBusy()) return;

    this.authBusy.set(true);
    this.authError.set('');

    try {
      if (!this.csrfToken()) {
        throw new Error('Session not ready.');
      }

      const body = new URLSearchParams({
        _csrf: this.csrfToken()
      });

      const response = await fetch('/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: body.toString()
      });

      if (!response.ok) {
        throw new Error('Logout failed. Please try again.');
      }

      await this.loadSession();

      if (this.currentUser()) {
        throw new Error('Logout could not be confirmed.');
      }

      this.closeAuth();
    } catch (error) {
      this.authError.set(
        error instanceof Error ? error.message : 'Logout failed.'
      );
    } finally {
      this.authBusy.set(false);
    }
  }


  openCreateReview(): void {
    this.editingReviewId.set(null);
    this.formRestaurant = '';
    this.formDish = '';
    this.formPrice = 0;
    this.formRating = 5;
    this.formComment = '';
    this.reviewError.set('');
    this.reviewNotice.set('');
    this.reviewFormOpen.set(true);
  }

  openEditReview(review: Review): void {
    if (!this.currentUser()) return;

    this.editingReviewId.set(review._id);
    this.formRestaurant = review.restaurant;
    this.formDish = review.dish;
    this.formPrice = review.price;
    this.formRating = review.rating;
    this.formComment = review.comment;
    this.reviewError.set('');
    this.reviewNotice.set('');
    this.reviewFormOpen.set(true);
  }

  closeReviewForm(): void {
    if (this.reviewSaving()) return;
    this.reviewFormOpen.set(false);
    this.editingReviewId.set(null);
    this.reviewError.set('');
  }

  async saveReview(): Promise<void> {
    if (this.reviewSaving()) return;

    this.reviewError.set('');
    this.reviewNotice.set('');

    if (!this.csrfToken()) {
      this.reviewError.set(
        'Session unavailable. Refresh the page and try again.'
      );
      return;
    }

    if (
      !this.formRestaurant.trim() ||
      !this.formDish.trim() ||
      !this.formComment.trim()
    ) {
      this.reviewError.set('Please complete every field.');
      return;
    }

    if (
      !Number.isFinite(this.formPrice) ||
      this.formPrice < 0
    ) {
      this.reviewError.set('Enter a valid nonnegative price.');
      return;
    }

    if (
      !Number.isInteger(this.formRating) ||
      this.formRating < 1 ||
      this.formRating > 5
    ) {
      this.reviewError.set('Select a rating from 1 to 5.');
      return;
    }

    const id = this.editingReviewId();

    if (id && !this.currentUser()) {
      this.reviewError.set('Please log in to edit reviews.');
      return;
    }

    this.reviewSaving.set(true);

    try {
      const response = await fetch(
        id
          ? `/api/reviews/${encodeURIComponent(id)}`
          : '/api/reviews',
        {
          method: id ? 'PUT' : 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            restaurant: this.formRestaurant.trim(),
            dish: this.formDish.trim(),
            price: this.formPrice,
            rating: this.formRating,
            comment: this.formComment.trim(),
            _csrf: this.csrfToken()
          })
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => null);

        throw new Error(
          response.status === 403
            ? 'Access denied or session expired. Refresh and try again.'
            : data?.error || `Unable to save review (HTTP ${response.status}).`
        );
      }

      this.reviewFormOpen.set(false);
      this.editingReviewId.set(null);

      await this.loadReviews();

      this.reviewNotice.set(
        id ? 'Review updated successfully.' : 'Review added successfully.'
      );
    } catch (error) {
      this.reviewError.set(
        error instanceof Error ? error.message : 'Could not save review.'
      );
    } finally {
      this.reviewSaving.set(false);
    }
  }

  async deleteReview(review: Review): Promise<void> {
    if (!this.currentUser() || this.reviewSaving()) return;

    const confirmed = window.confirm(
      `Delete the review for ${review.restaurant} - ${review.dish}?`
    );

    if (!confirmed) return;

    this.reviewSaving.set(true);
    this.reviewError.set('');
    this.reviewNotice.set('');

    try {
      const response = await fetch(
        `/api/reviews/${encodeURIComponent(review._id)}`,
        {
          method: 'DELETE',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            _csrf: this.csrfToken()
          })
        }
      );

      if (!response.ok) {
        throw new Error(
          `Could not delete review (HTTP ${response.status}).`
        );
      }

      await this.loadReviews();
      this.reviewNotice.set('Review deleted successfully.');
    } catch (error) {
      this.reviewError.set(
        error instanceof Error ? error.message : 'Delete failed.'
      );
    } finally {
      this.reviewSaving.set(false);
    }
  }

}
