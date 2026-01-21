import type { NextApiRequest, NextApiResponse } from 'next'
import { hyperliquidAdapter } from '~/containers/FundingRates/adapters/hyperliquid'
import { lighterAdapter } from '~/containers/FundingRates/adapters/lighter'
import { buildFundingRateColumns } from '~/containers/FundingRates/service'
import { fetchAssetsFromPerps, fetchPerpsExchanges } from '~/containers/FundingRates/queries'
import type { AssetSummary, FundingRateColumn } from '~/containers/FundingRates/types'

type FundingRatesResponse = {
	assets: AssetSummary[]
	columns: FundingRateColumn[]
	meta: {
		generatedAt: number
		status: 'empty' | 'partial' | 'ok'
	}
}

export default async function handler(req: NextApiRequest, res: NextApiResponse<FundingRatesResponse | { error: string }>) {
	if (req.method !== 'GET') {
		return res.status(405).json({ error: 'Method not allowed' })
	}

	const [protocols, assets] = await Promise.all([fetchPerpsExchanges(20), fetchAssetsFromPerps(20)])

	const findProtocol = (needle: string) => {
		for (const protocol of protocols) {
			const name = protocol.name.toLowerCase()
			const id = protocol.id.toLowerCase()
			const slug = protocol.slug?.toLowerCase() ?? ''
			if (name.includes(needle) || id.includes(needle) || slug.includes(needle)) return protocol
		}
		return null
	}

	const hyperliquidProtocol = findProtocol('hyperliquid')
	const lighterProtocol = findProtocol('lighter')

	const adapters = [
		{
			...hyperliquidAdapter,
			protocol: { ...hyperliquidAdapter.protocol, ...(hyperliquidProtocol ?? {}) }
		},
		{
			...lighterAdapter,
			protocol: { ...lighterAdapter.protocol, ...(lighterProtocol ?? {}) }
		}
	]
	const columns = await buildFundingRateColumns(assets, adapters)

	return res.status(200).json({
		assets,
		columns,
		meta: {
			generatedAt: Date.now(),
			status: columns.length > 0 ? 'ok' : 'empty'
		}
	})
}
