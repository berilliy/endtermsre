import React from 'react'
import apiBaseUrl from '../apiBaseUrl'

export default async function fetchAlbumAPI(albumName, albumArtist, setAlbumInfo) {
  const url = `${apiBaseUrl}/catalog/album?artist=${encodeURIComponent(albumArtist)}&album=${encodeURIComponent(albumName)}`
    try {
      const res = await fetch(url);
      const albumData = await res.json();
      setAlbumInfo(albumData.album);
      console.log(albumData.album);
    } catch (err) {
      console.log(err);
    }
  }
