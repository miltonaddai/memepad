// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title MemepadCoin
/// @notice ERC-20 meme coin; full supply minted to the bonding curve at creation.
contract MemepadCoin is ERC20 {
    uint256 public constant MAX_SUPPLY = 1_000_000_000 ether;

    constructor(string memory name_, string memory symbol_, address recipient_) ERC20(name_, symbol_) {
        _mint(recipient_, MAX_SUPPLY);
    }
}
