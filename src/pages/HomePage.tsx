import { CryptoSection } from '@/components/home/CryptoSection'
import { CategoryTiles } from '@/components/home/CategoryTiles'
import { FreeDeliveryBand } from '@/components/home/FreeDeliveryBand'
import { Hero } from '@/components/home/Hero'
import { ShopByBrand } from '@/components/home/ShopByBrand'
import { WhyCheapSection } from '@/components/home/WhyCheapSection'
import { CRYPTO, DELIVERY, WHY_CHEAP, TRENDING_SEARCHES } from '@/content/home'

// Sections that need data the backend does not send yet (hot slides, featured products, banners, bento)
// are switched off here and come back as the backend grows.
export function Component() {
  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 py-8 sm:px-8">
            <Hero products={[]} trending={TRENDING_SEARCHES} />
      <CategoryTiles />
      <ShopByBrand />
      <FreeDeliveryBand info={DELIVERY} />
      <CryptoSection info={CRYPTO} />
      <WhyCheapSection info={WHY_CHEAP} />
    </div>
  )
}