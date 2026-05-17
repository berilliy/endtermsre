import React from 'react'
import apiBaseUrl from './apiBaseUrl'

export default async function fetchChartAPI(setData, genre, page) {
    const url = `${apiBaseUrl}/catalog/top?genre=${encodeURIComponent(genre)}&page=${page}`
    try {
      const res = await fetch(url)
      const chartData = await res.json()
      setData(chartData.albums?.album || [])
    } catch (err) {
      console.log(err)
    }
  }
