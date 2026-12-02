import { Link, useNavigate } from 'react-router-dom'
import { Heart } from 'lucide-react'
import type { Product } from '../../types'
import { ProductArt } from '../art/papercraft'
import { buttonClass } from '../ui'
import { cx, formatPrice } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

export function FavoriteButton({ product, className }: { product: Product; className?: string }) {
  const { user, favorites, toggleFavorite } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const on = favorites.includes(product.id)
  return (
    <button
      type="button"
      onClick={async (e) => {
        e.preventDefault()
        if (!user) {
          toast('Sign in to save favourites')
          nav('/login', { state: { from: `/shop/${product.slug}` } })
          return
        }
        await toggleFavorite(product.id)
        toast(on ? `Removed ${product.name} from favourites` : `Saved ${product.name} to favourites`)
      }}
      aria-pressed={on}
      aria-label={on ? `Remove ${product.name} from favourites` : `Save ${product.name} to favourites`}
      className={cx('grid size-10 place-items-center rounded-full bg-paper/85 backdrop-blur transition-colors hover:bg-paper', className)}
    >
      <Heart className={cx('size-[18px]', on ? 'fill-terracotta text-terracotta' : 'text-ink-soft')} aria-hidden />
    </button>
  )
}

export function ProductCard({ product, size = 'md' }: { product: Product; size?: 'md' | 'lg' }) {
  return (
    <article className="group relative flex flex-col">
      <Link to={`/shop/${product.slug}`} className="die-cut-sm relative block overflow-hidden rounded-[var(--radius-card)]" tabIndex={-1} aria-hidden>
        <ProductArt art={product.art} title={`${product.name}: box, main gift and papercraft`} className="aspect-square w-full transition-transform duration-700 ease-[var(--ease-paper)] group-hover:scale-[1.03]" />
      </Link>
      <FavoriteButton product={product} className="absolute right-3 top-3" />
      <div className="flex flex-1 flex-col pt-5">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className={size === 'lg' ? 'text-4xl' : 'text-[1.7rem]'}>
            <Link to={`/shop/${product.slug}`} className="hover:text-lavender-deep">
              {product.name}
            </Link>
          </h3>
          <span className="shrink-0 tabular-nums text-ink-soft">{formatPrice(product.priceCents)}</span>
        </div>
        <p className="mt-2 text-[0.95rem] text-ink-soft">
          {product.mainGift.title}, plus a paper {product.papercraft.figure.toLowerCase()} to fold.
        </p>
        <div className="mt-auto pt-5">
          <Link to={`/shop/${product.slug}`} className={buttonClass('ghost', 'sm')}>
            Discover Box
          </Link>
        </div>
      </div>
    </article>
  )
}
