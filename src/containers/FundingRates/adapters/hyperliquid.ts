import { fetchJson } from '~/utils/async'
import type { AssetSummary } from '../types'
import type { FundingRatesAdapter } from './types'

const HYPERLIQUID_INFO_URL = 'https://api.hyperliquid.xyz/info'

type HyperliquidMeta = {
	universe: Array<{
		name: string
	}>
}

type HyperliquidAssetCtx = {
	funding?: string
}

export const hyperliquidAdapter: FundingRatesAdapter = {
	protocol: {
		id: 'hyperliquid',
		name: 'Hyperliquid',
		slug: 'hyperliquid',
		logo: 'https://icons.llama.fi/hyperliquid.png'
	},
	intervalHours: 4,
	async fetchRates(assets: AssetSummary[]) {
		const payload = { type: 'metaAndAssetCtxs' }
		const response = await fetchJson(HYPERLIQUID_INFO_URL, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(payload),
			timeout: 30_000
		})

		if (!Array.isArray(response) || response.length < 2) {
			return {}
		}

		const meta = response[0] as HyperliquidMeta
		const assetCtxs = response[1] as HyperliquidAssetCtx[]

		const universe = Array.isArray(meta?.universe) ? meta.universe : []
		const fundingBySymbol = new Map<string, number>()

		universe.forEach((entry, index) => {
			const symbol = entry?.name?.toUpperCase()
			const funding = assetCtxs?.[index]?.funding
			if (!symbol || funding == null) return

			const numeric = Number(funding)
			if (Number.isNaN(numeric)) return

			// Normalize to percent for UI rendering, rounded to 4 decimals.
			fundingBySymbol.set(symbol, Number((numeric * 100).toFixed(4)))
		})

		const rates: Record<string, number | null> = {}
		assets.forEach((asset) => {
			const symbol = asset.symbol.toUpperCase()
			rates[symbol] = fundingBySymbol.has(symbol) ? fundingBySymbol.get(symbol)! : null
		})

		return rates
	}
}
