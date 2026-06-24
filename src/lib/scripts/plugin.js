import {open, save} from '@tauri-apps/plugin-dialog';

export const getSaveFilePath = async () => {
    // Open a selection dialog for a single file, disallowing directories
    const selectedPath = await save({
        // multiple: false,
        // directory: false,
    });

    if (selectedPath === null) {
        // User cancelled the dialog
        console.log('User cancelled file selection');
    } else {
        // 'selectedPath' is the full, real file path (a string)
        console.log('Selected file path:', selectedPath);
        return selectedPath
    }
};
export const openFilePath = async () => {
    // Open a selection dialog for a single file, disallowing directories
    const selectedPath = await open({
        multiple: false,
        // directory: false,
    });

    if (selectedPath === null) {
        // User Cancel the dialog
        console.log('User cancelled file selection');
    } else {
        // 'selectedPath' is the full, real file path (a string)
        console.log('Selected file path:', selectedPath);
        return selectedPath
    }
};