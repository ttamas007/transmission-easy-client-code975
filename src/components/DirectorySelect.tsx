import { getMessage } from '../tools/i18n';
import React, { ChangeEvent, useId } from 'react';
import { CUSTOM_PATH_INDEX, DEFAULT_PATH_INDEX } from '../constants';
import type { Folder } from '../types/bg';

interface DirectorySelectProps {
  folders: Folder[];
  name?: string;
  defaultValue?: number;
  showCustomOption?: boolean;
  onChange?: (e: ChangeEvent<HTMLSelectElement>) => void;
  label?: string;
}

const DirectorySelect = ({
  folders,
  name = 'directory',
  defaultValue = DEFAULT_PATH_INDEX,
  showCustomOption = false,
  onChange,
  label,
}: DirectorySelectProps) => {
  const id = useId();
  if (!folders.length) {
    return null;
  }

  return (
    <div className="nf-subItem">
      <label htmlFor={id}>{label || getMessage('path')}</label>
      <select id={id} name={name} defaultValue={defaultValue} onChange={onChange}>
        {/* This option was rendered with no text at all, and it is the
            pre-selected one in the Move dialog: the user saw a blank line
            with nothing saying it means "type a path below". */}
        {showCustomOption && <option value={CUSTOM_PATH_INDEX}>{getMessage('DT_CUSTOM')}</option>}
        <option value={DEFAULT_PATH_INDEX}>{getMessage('defaultPath')}</option>
        {folders.map((folder, index) => (
          <option key={`option-${index}`} value={index}>
            {folder.name || folder.path}
          </option>
        ))}
      </select>
    </div>
  );
};

export default DirectorySelect;
