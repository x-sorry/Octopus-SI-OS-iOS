# iOS transport parity

Generated from `app/electron/preload.cjs`. Exposed transport methods: **245**.

The authenticated host routes the original preload transport for every exposed method. `Bridge` records whether the method uses RPC or WSS/local iOS adaptation. `iOS adaptation` remains `pending audit` until its interaction is tested on an iPhone; a bridge route alone is not feature parity.

Platform-specific browser path: on iOS, direct `browser.native.v1` surfaces now use the existing `ProjectedBrowserSurface` canvas/screencast UI backed by the owning Electron `webContents.debugger`. Desktop continues to use its native `WebContentsView`/owned-guest embedding. Contract tests cover debugger screencast frames, acknowledgements, input and model-active read-only behavior; a live emulator browser session is still required before marking the feature fully verified.

## Events

| Method | Bridge | iOS adaptation | Notes |
|---|---|---|---|
| `onClientWindowCloseRequested` | WSS subscription | iOS adapter implemented | Upstream preload subscription is relayed over WSS. |
| `onClientWindowCloseCancelled` | WSS subscription | iOS adapter implemented | Upstream preload subscription is relayed over WSS. |
| `onClientPaneDragState` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onClientPaneTransferAccepted` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onClientPaneTransferFinalized` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onClientPaneTransferCancelled` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onWindowPointerUpdate` | WSS subscription | iOS adapter implemented | Upstream preload subscription is relayed over WSS. |
| `onChatgptAccountChanged` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onClientBrowserState` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onClientBrowserOpened` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onDictationStreamEvent` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onProjectionChanged` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onRuntimeHostState` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onTerminalData` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onTerminalExit` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onCdpViewerEvent` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onNativeBrowserViewerEvent` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onProcessViewerEvent` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onWindowStateChanged` | WSS subscription | iOS adapter implemented | Upstream preload subscription is relayed over WSS. |
| `onNavigateBack` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onNavigateForward` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onGlobalDictationRequested` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onNativeClientCommand` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onOpenRunRequested` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onClientAccessLocked` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onClientPaneTransferCompleted` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onOpenWorkerEnvironmentRequested` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onWorkerEnvironmentWindowTarget` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onClientSurfaceDocumentsChanged` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onClientExtensionsChanged` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onApplicationConnectionProgress` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onApplicationLifecycleProgress` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onWorkspaceSetupProgress` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onClientSetupProgress` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |
| `onUpdateState` | WSS subscription | pending audit | Upstream preload subscription is relayed over WSS. |

## Access and identity

| Method | Bridge | iOS adaptation | Notes |
|---|---|---|---|
| `accessStatus` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `configureAccess` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `unlockAccess` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `unlockWatcher` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `switchAccessProfile` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `touchIdStatus` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `setTouchIdEnabled` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `unlockWithTouchId` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `lockAccess` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `labAccess` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `updateLabAccess` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `accessDetails` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `updateAdministratorAccess` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `requestMicrophoneAccess` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `requestCameraAccess` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `cameraAccessStatus` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |

## Chat and runtime

| Method | Bridge | iOS adaptation | Notes |
|---|---|---|---|
| `clientWindowBootstrap` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `setHistoryNavigationState` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `openQuickTaskWindow` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `closeQuickTaskWindow` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `openTaskMonitorWindow` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `setTaskMonitorWindowPinned` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `providerInterfaces` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `bootStatus` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `chatgptAccount` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `chatgptRateLimits` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `chatgptAccountSessions` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `chatgptSwitchWorkspace` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `chatgptLogout` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `chatgptSignInStart` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `chatgptSignInStatus` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `chatgptSignInCancel` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `runtimeStatus` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `validateRuntimeEndpoint` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `projectionRead` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `readCodexUsage` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `refreshProviderModels` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `requestTaskTitle` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `submitChatTurn` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `readOperatorChatArtifacts` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `submitOperatorTurnControl` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `submitChatSteer` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `updateChatPins` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |

## Files and artifacts

| Method | Bridge | iOS adaptation | Notes |
|---|---|---|---|
| `selectClientDirectory` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `selectClientAttachments` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `stageDroppedAttachments` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `readClientAttachmentPreview` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `discardClientAttachmentStages` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `beginClientAttachmentStage` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `appendClientAttachmentStage` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `finalizeClientAttachmentStage` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `abortClientAttachmentStage` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `saveClientFile` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `downloadClientFileCopy` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `openClientFile` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `listClientFileOpenTargets` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `openClientFileWithApplication` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `startClientFileDrag` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `listWatchProfiles` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `probeWatchProfile` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `saveWatchProfile` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `removeWatchProfile` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `saveGestureTrace` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `beginClientPaneTransfer` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `beginClientPaneDrag` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `moveClientPaneDrag` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `finishClientPaneDrag` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `cancelClientPaneDrag` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `reattachClientPane` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `detachClientPane` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `pendingClientPaneSourceFinalizations` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `acknowledgeClientPaneSourceFinalization` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `registerClientPaneDropZone` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `anchorClientPaneDrop` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `acceptClientPaneTransfer` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `commitClientPaneTransfer` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `acknowledgeClientPaneTransfer` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `rejectClientPaneTransfer` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `cancelClientPaneTransfer` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `pendingClientPaneTransfers` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `pendingClientPaneDestinationTransfers` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `resumeClientPaneTransfer` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `finalizeClientPaneTransfer` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `setPowerSaveBlocker` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `saveSetupFile` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `openSetupFile` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `nativeBrowserDownloads` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `browserSavedPermissions` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `desktopSavedApplicationPermissions` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `listWorkerEnvironmentFiles` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `readWorkerEnvironmentFile` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `readWorkerEnvironmentFilePreview` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `readWorkerEnvironmentFileAttachment` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `writeWorkerEnvironmentFile` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `performWorkerEnvironmentFileSystemAction` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `osFileRoots` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `listOsFiles` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `readOsFile` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `writeOsFile` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `performOsFileSystemAction` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `readClientExtensionFilesystemSource` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `saveDictationRecording` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `submitInterfaceArtifact` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `beginInterfaceArtifactStream` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `appendInterfaceArtifactStream` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `finalizeInterfaceArtifactStream` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `abortInterfaceArtifactStream` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |

## Voice and media

| Method | Bridge | iOS adaptation | Notes |
|---|---|---|---|
| `revealGestureTrace` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `setGlobalDictationShortcut` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `transcribeDictation` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `startDictationStream` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `appendDictationAudio` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `finishDictationStream` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `cancelDictation` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `readDictationRecordings` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `configureDictationRecordings` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `readDictationRecording` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `updateDictationRecording` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `deleteDictationRecording` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |

## Browser and computer

| Method | Bridge | iOS adaptation | Notes |
|---|---|---|---|
| `windowZoomFactor` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `openClientWindow` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `clientWindowReady` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `registerClientWindowCloseGuard` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `unregisterClientWindowCloseGuard` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `resolveClientWindowClose` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `windowState` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `setWindowAppearance` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `setWindowChromeVisible` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `openWorkerEnvironmentWindow` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `setWorkerEnvironmentWindowPinned` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `windowControl` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `openLaunchTerminal` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `writeLaunchTerminal` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `resizeLaunchTerminal` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `openTerminal` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `writeTerminal` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `resizeTerminal` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `closeTerminal` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `mutateApplicationPrivateConfiguration` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `applicationConnectionProbe` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `applicationConnectionConnect` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `applicationConnectionCancel` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `applicationConnectionDisconnect` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `openCdpViewer` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `prepareNativeBrowserViewer` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `acknowledgeNativeBrowserViewer` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `nativeBrowserCursorArrived` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `syncNativeBrowserViewer` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `nativeBrowserViewerAction` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `closeNativeBrowserViewer` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `clientBrowser` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `closeNativeBrowserPage` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `desktopComputerUseSettings` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `openDesktopPermissions` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `desktopSurfaceRequest` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `desktopApplicationView` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `cdpViewerAction` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `closeCdpViewer` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `openProcessViewer` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `processViewerAction` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `closeProcessViewer` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |

## Settings and extensions

| Method | Bridge | iOS adaptation | Notes |
|---|---|---|---|
| `updateState` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `checkForUpdates` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `startAppUpdate` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `confirmAppUpdateConflict` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `cancelAppUpdate` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `archiveHomeForFreshSetup` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `setupStorageEstimate` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `collectSupportReportMobile` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `supportReportTextMobile` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `supportIssueUrlMobile` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `logClientEvent` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `openClientLogs` | Authenticated RPC | iOS adapter implemented | Verify handler behavior and UI workflow on iOS. |
| `exportClientLogs` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `loginItemSettings` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `workspaceSetupState` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `clientSetupRead` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `clientSetupReadCurrent` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `clientSetupBegin` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `clientSetupCancel` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `clientSetupResume` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `clientSurfaceDocuments` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `clientExtensions` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `mutateClientExtension` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `setClientExtensionCredential` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `checkClientExtensionCredential` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `applyClientExtensionLifecycle` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `revealClientExtensions` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |
| `runClientExtensionAction` | Authenticated RPC | pending audit | Verify handler behavior and UI workflow on iOS. |

## Other

| Method | Bridge | iOS adaptation | Notes |
|---|---|---|---|
| `showClientContextMenu` | Authenticated RPC | pending audit | Audit and verify. |
| `cancelClientContextMenu` | Authenticated RPC | pending audit | Audit and verify. |
| `appInfo` | Authenticated RPC | pending audit | Audit and verify. |
| `openReleasePage` | Authenticated RPC | pending audit | Audit and verify. |
| `readPreviousHome` | Authenticated RPC | pending audit | Audit and verify. |
| `dismissPreviousHome` | Authenticated RPC | pending audit | Audit and verify. |
| `revealPreviousHome` | Authenticated RPC | pending audit | Audit and verify. |
| `previewHomeArchive` | Authenticated RPC | pending audit | Audit and verify. |
| `openProblemReport` | Authenticated RPC | pending audit | Audit and verify. |
| `runClientDoctor` | Authenticated RPC | pending audit | Audit and verify. |
| `copyText` | Authenticated RPC | pending audit | Audit and verify. |
| `setNativeCommandShortcuts` | Authenticated RPC | pending audit | Audit and verify. |
| `openRunInMain` | Authenticated RPC | pending audit | Audit and verify. |
| `openWorkerEnvironmentInMain` | Authenticated RPC | pending audit | Audit and verify. |
| `relaunchClient` | Authenticated RPC | pending audit | Audit and verify. |
| `defaults` | Authenticated RPC | pending audit | Audit and verify. |
| `mutateScheduledInterface` | Authenticated RPC | pending audit | Audit and verify. |
| `mutateOctopusOsWorkspace` | Authenticated RPC | pending audit | Audit and verify. |
| `inspectWorkerEnvironmentGit` | Authenticated RPC | pending audit | Audit and verify. |
| `performWorkerEnvironmentOperatorAction` | Authenticated RPC | pending audit | Audit and verify. |
| `requestComposerPrediction` | Authenticated RPC | pending audit | Audit and verify. |
