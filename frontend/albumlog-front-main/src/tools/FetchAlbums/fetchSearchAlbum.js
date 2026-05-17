import React from 'react'
import apiBaseUrl from '../apiBaseUrl'

export default async function fetchSearchAlbum(searchId, setAlbumInfo, page) {
    const url = `${apiBaseUrl}/catalog/search?query=${encodeURIComponent(searchId)}&page=${page}`
    try {
      const res = await fetch(url);
      const albumData = await res.json();
      setAlbumInfo(albumData.results.albummatches.album);
    } catch (err) {
      console.log(err);
    }
  }
