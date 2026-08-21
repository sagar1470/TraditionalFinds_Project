import React from 'react'
import Modal from './ui/Modal'

/**
 * Full-size image viewer.
 *
 * The old version had no backdrop at all (its wrapper was a bare `fixed` div
 * with no background), so the page behind showed straight through, and a typo'd
 * `max-h[80vh]` class meant the height cap never applied.
 */
const DisplayImage = ({ imgUrl, onClose }) => (
  <Modal onClose={onClose} size="full" bare>
    <div className="flex items-center justify-center bg-ink-100 p-4">
      <img
        src={imgUrl}
        alt=""
        className="max-h-[80vh] w-auto max-w-full rounded-lg object-contain"
      />
    </div>
  </Modal>
)

export default DisplayImage
