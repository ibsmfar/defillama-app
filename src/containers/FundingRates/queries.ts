import { ADAPTER_TYPES } from '~/containers/DimensionAdapters/constants'
import { COINS_MCAPS_API, DIMENSIONS_OVERVIEW_API, ICONS_CDN } from '~/constants'
import { tokenIconUrl } from '~/utils'
import { fetchJson } from '~/utils/async'
import { AssetSummary, ExchangeSummary, FundingRateRow } from './types'

const coinIconUrl = (symbolOrName: string) =>
	`${ICONS_CDN.replace('icons.llamao.fi', 'icons.llama.fi')}/${symbolOrName.toLowerCase()}.png`

// Fetch perp protocols programmatically from the adapters overview API
export async function fetchPerpsExchanges(limit = 10): Promise<ExchangeSummary[]> {
	const url = `${DIMENSIONS_OVERVIEW_API}/${ADAPTER_TYPES.PERPS}?excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true`

	try {
		const data = await fetchJson(url, { timeout: 30_000 })
		const protocols = Array.isArray(data?.protocols) ? data.protocols : []

		const parsed = protocols
			.filter((p: any) => !!p?.name)
			.filter((p: any) => !p?.doublecounted) // exclude wrappers
			.sort((a: any, b: any) => (b.total24h ?? 0) - (a.total24h ?? 0))
			.slice(0, limit)
			.map((p: any) => ({
				id: p.defillamaId || p.slug || p.name,
				name: p.displayName || p.name,
				logo: p.logo || tokenIconUrl(p.name),
				slug: p.slug
			}))

		if (parsed.length > 0) return parsed
	} catch (error) {
		console.warn('Failed to fetch perps exchanges; falling back to empty list', error)
	}

	// Fallback to a small fixed list so the UI is populated even if the API is unreachable.
	return [
		{ id: 'hyperliquid', name: 'Hyperliquid', logo: 'https://icons.llama.fi/hyperliquid.png' },
		{ id: 'lighter', name: 'Lighter', logo: 'https://icons.llama.fi/lighter.png' },
		{ id: 'extended', name: 'Extended', logo: 'https://icons.llama.fi/extended.png' },
		{ id: 'variational', name: 'Variational', logo: 'https://icons.llama.fi/variational.png' },
		{ id: 'pacifica', name: 'Pacifica', logo: 'https://icons.llama.fi/pacifica.png' },
		{ id: 'paradex', name: 'Paradex', logo: 'https://icons.llama.fi/paradex.png' }
	].slice(0, limit)
}

// Fetch assets programmatically. We reuse the same overview endpoint because it already includes chain info.
// If you want broader assets later, wire to coins API; for now we pick distinct underlying assets seen in perps protocols if present.
export async function fetchAssetsFromPerps(limit = 10): Promise<AssetSummary[]> {
	// Try to take top assets by market cap from the coins API.
	try {
		const data = await fetchJson(COINS_MCAPS_API, { timeout: 30_000 })
		const coins = Array.isArray(data) ? data : Array.isArray(data?.coins) ? data.coins : []
		const parsed = coins
			.filter((c: any) => c?.symbol && c?.name)
			.slice(0, limit)
			.map((c: any) => ({
				id: c.symbol.toUpperCase(),
				symbol: c.symbol.toUpperCase(),
				name: c.name,
				logo: coinIconUrl(c.symbol || c.name)
			}))

		if (parsed.length > 0) return parsed
	} catch (error) {
		console.warn('Failed to fetch assets from coins API; falling back to defaults', error)
	}

	// Fallback to a few majors to keep the UI populated.
	return [
		{ id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', logo: 'https://icons.llama.fi/bitcoin.png' },
		{ id: 'ethereum', symbol: 'ETH', name: 'Ethereum', logo: 'https://icons.llama.fi/ethereum.png' },
		{ id: 'solana', symbol: 'SOL', name: 'Solana', logo: 'https://icons.llama.fi/solana.png' }
	].slice(0, limit)
}

// Temporary mock generator to surface the table; replace with real funding-rate data when available.
export function buildMockFundingRates(assets: AssetSummary[], exchanges: ExchangeSummary[]): FundingRateRow[] {
	const pickRate = () => {
		// Deterministic-ish placeholder: alternate signs and small magnitudes
		const base = Math.random() * 0.015
		const sign = Math.random() > 0.5 ? 1 : -1
		return `${(base * sign * 100).toFixed(3)}%`
	}

	return assets.map((asset, idx) => {
		const rates: Record<string, string | null> = {}
		exchanges.forEach((ex, exIdx) => {
			// leave some blanks to mimic missing data
			const show = (idx + exIdx) % 5 !== 0
			rates[ex.id] = show ? pickRate() : null
		})
		return { asset, rates }
	})
}
