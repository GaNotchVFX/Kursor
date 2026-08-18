/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

type PageBounds = { fromIdx: number; toIdx: number } // toIdx is INCLUSIVE

const pageBounds = (pageNumber: number, pageSize: number): PageBounds => ({
	fromIdx: pageSize * (pageNumber - 1),
	toIdx: pageSize * pageNumber - 1,
})

const pageMeta = (totalLength: number, pageNumber: number, { toIdx }: PageBounds) => ({
	hasNextPage: (totalLength - 1) - toIdx >= 1,
	hasPrevPage: pageNumber > 1,
	itemsRemaining: Math.max(0, totalLength - (toIdx + 1)),
})

export const paginateItems = <T>(allItems: readonly T[], pageNumber: number, pageSize: number) => {
	const bounds = pageBounds(pageNumber, pageSize)
	return {
		items: allItems.slice(bounds.fromIdx, bounds.toIdx + 1),
		...pageMeta(allItems.length, pageNumber, bounds),
	}
}

export const paginateStr = (fullStr: string, pageNumber: number, pageSize: number) => {
	const bounds = pageBounds(pageNumber, pageSize)
	return {
		str: fullStr.slice(bounds.fromIdx, bounds.toIdx + 1),
		...pageMeta(fullStr.length, pageNumber, bounds),
	}
}
